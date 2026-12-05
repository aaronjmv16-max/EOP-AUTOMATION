const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

const EMBED_GOLD = 0xC59B27; // Warm gold sampled from your screenshot

const command = new SlashCommandBuilder()
  .setName('embed')
  .setDescription('Create a single gold embed with sections and direct image file uploads.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
  .addStringOption(option =>
    option
      .setName('title')
      .setDescription('Main title of the embed (e.g., RESOURCES)')
      .setRequired(true)
  );

// Dynamically register 10 optional section groups (title + text + image attachment file)
for (let i = 1; i <= 10; i++) {
  command
    .addStringOption(option =>
      option
        .setName(`section_${i}_title`)
        .setDescription(`Header for section ${i} (e.g., The Wiki)`)
        .setRequired(false)
    )
    .addStringOption(option =>
      option
        .setName(`section_${i}_text`)
        .setDescription(`Body text for section ${i} (use \\n for new lines)`)
        .setRequired(false)
    )
    .addAttachmentOption(option =>
      option
        .setName(`section_${i}_image`)
        .setDescription(`Upload an image file for section ${i}`)
        .setRequired(false)
    );
}

// Optional footer/bottom image file upload
command.addAttachmentOption(option =>
  option
    .setName('image_file')
    .setDescription('Upload a full-width image file for the bottom of the embed')
    .setRequired(false)
);

module.exports = {
  data: command,

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true }); // Defer since processing attachments can take a split second

    const mainTitle = interaction.options.getString('title');
    const footerImageAttachment = interaction.options.getAttachment('image_file');

    const contentBlocks = [];
    const filesToUpload = [];

    // Loop through all 10 possible sections
    for (let i = 1; i <= 10; i++) {
      const secTitle = interaction.options.getString(`section_${i}_title`);
      const secText = interaction.options.getString(`section_${i}_text`);
      const secAttachment = interaction.options.getAttachment(`section_${i}_image`);

      if (secTitle || secText || secAttachment) {
        const block = [];
        if (secTitle) block.push(`### ${secTitle}`);
        if (secText) block.push(secText.replace(/\\n/g, '\n'));

        // If an image file was attached for this section, reference it using Discord attachment syntax (attachment://filename)
        if (secAttachment) {
          filesToUpload.push(secAttachment);
          block.push(`[View Image for ${secTitle || `Section ${i}`}](attachment://${secAttachment.name})`);
        }

        contentBlocks.push(block.join('\n'));
      }
    }

    // Join sections together with Markdown horizontal rule lines (---)
    const sectionsFormatted = contentBlocks.join('\n\n---\n\n');

    // Combine the main title at the top, a divider line, and all section blocks
    const fullDescription = [`## ${mainTitle}`, '---', sectionsFormatted].join('\n\n');

    if (fullDescription.length > 4096) {
      return interaction.editReply({
        content: `Your embed is **${fullDescription.length}** characters long. Discord's limit is **4,096** characters—please shorten your text or use fewer sections.`
      });
    }

    const embed = new EmbedBuilder()
      .setColor(EMBED_GOLD)
      .setDescription(fullDescription);

    // If a global footer image file was attached, add it to files array and set it
    if (footerImageAttachment) {
      filesToUpload.push(footerImageAttachment);
      embed.setImage(`attachment://${footerImageAttachment.name}`);
    }

    // Send the embed along with any attached image files to the channel
    await interaction.channel.send({
      embeds: [embed],
      files: filesToUpload
    });

    await interaction.editReply({ content: 'Embed posted successfully!' });
  },
};
