const { SlashCommandBuilder } = require("discord.js");
const db = require("../../db");
const { formatStats } = require("../../utils");
const { buildEmbed } = require("../../embeds");

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName("invites")
    .setDescription("عرض إحصائيات الدعوات لعضو")
    .addUserOption((opt) => opt.setName("member").setDescription("العضو (اختياري)")),

  async execute(client, interaction) {
    const target = interaction.options.getUser("member") || interaction.user;
    const stats = await db.getInviteStats(interaction.guild.id, target.id);
    const data = formatStats(stats);

    const embed = buildEmbed({
      type: "info",
      title: `إحصائيات الدعوات`,
      fields: [
        { name: "✅ حقيقية", value: `${data.real}`, inline: true },
        { name: "❌ وهمية", value: `${data.fake}`, inline: true },
        { name: "📊 المجموع", value: `${data.total}`, inline: true }
      ]
    });
    embed.thumbnail = { url: target.displayAvatarURL({ size: 128 }) };
    embed.description = `العضو: <@${target.id}>`;

    return interaction.reply({ embeds: [embed] });
  }
};
