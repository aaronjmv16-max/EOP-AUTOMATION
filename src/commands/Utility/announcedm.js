import {
  ActionRowBuilder,
  ApplicationCommandOptionType,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  Colors,
  EmbedBuilder,
  GuildMember,
  MessageFlags,
  PermissionsBitField,
} from "discord.js";
import Command from "../../base/classes/Command";
import CustomClient from "../../base/classes/CustomClient";
import Category from "../../base/enums/Category";

const ALLOWED_ROLE_ID = "1578249954575523850";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default class AnnounceDm extends Command {
  constructor(client: CustomClient) {
    super(client, {
      name: "announce-dm",
      description: "DM server members an announcement embed with a link button",
      category: Category.Utilities,
      default_member_permissions: PermissionsBitField.Flags.SendMessages,
      dm_permission: false,
      cooldown: 10,
      dev: false,
      options: [
        {
          name: "title",
          description: "Embed title",
          type: ApplicationCommandOptionType.String,
          required: true,
        },
        {
          name: "message",
          description: "Announcement body text",
          type: ApplicationCommandOptionType.String,
          required: true,
        },
        {
          name: "url",
          description: "Link for the button (https://...)",
          type: ApplicationCommandOptionType.String,
          required: true,
        },
        {
          name: "button_label",
          description: "Button text",
          type: ApplicationCommandOptionType.String,
          required: false,
        },
      ],
    });
  }

  async Execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guild || !interaction.member) return;

    const member = interaction.member as GuildMember;
    if (!member.roles.cache.has(ALLOWED_ROLE_ID)) {
      return interaction.reply({
        content: "You do not have the required role to use this command.",
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const title = interaction.options.getString("title", true);
    const message = interaction.options.getString("message", true);
    const url = interaction.options.getString("url", true);
    const buttonLabel =
      interaction.options.getString("button_label") ?? "Open the announcement";

    const embed = new EmbedBuilder()
      .setColor(Colors.Gold)
      .setTitle(title)
      .setDescription(message)
      .setFooter({
        text: `${interaction.guild.name} • Sent by ${interaction.user.username}`,
      })
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel(buttonLabel)
        .setStyle(ButtonStyle.Link)
        .setURL(url)
    );

    const members = await interaction.guild.members.fetch();
    let sent = 0;
    let skipped = 0;

    for (const [, targetMember] of members) {
      if (targetMember.user.bot) {
        skipped++;
        continue;
      }

      try {
        await targetMember.send({ embeds: [embed], components: [row] });
        sent++;
      } catch {
        skipped++;
      }

      await sleep(1000);
    }

    return interaction.editReply({
      content: `Finished sending DMs. Delivered: **${sent}** | Skipped/failed: **${skipped}**.`,
    });
  }
}
