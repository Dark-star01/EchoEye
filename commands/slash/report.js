const { SlashCommandBuilder, AttachmentBuilder } = require("discord.js");
const db = require("../../db");
const { buildEmbed } = require("../../embeds");

function toCsv(rows, guild) {
  const header = "user_id,username,real_invites,fake_invites,total\n";
  const lines = rows.map((row) => {
    const member = guild.members.cache.get(row.user_id);
    const username = member ? member.user.tag.replace(/,/g, " ") : row.user_id;
    const real = row.real_invites || 0;
    const fake = row.fake_invites || 0;
    return `${row.user_id},${username},${real},${fake},${real + fake}`;
  });
  return header + lines.join("\n");
}

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName("report")
    .setDescription("تصدير تقرير إحصائيات الدعوات لكل السيرفر (CSV)"),

  async execute(client, interaction) {
    await interaction.deferReply();

    const rows = await db.getAllInviteStats(interaction.guild.id);

    if (rows.length === 0) {
      return interaction.editReply({
        embeds: [buildEmbed({ type: "info", title: "التقرير", description: "لا يوجد بيانات دعوات مسجلة بعد." })]
      });
    }

    const sorted = [...rows].sort((a, b) => (b.real_invites || 0) - (a.real_invites || 0));
    const csv = toCsv(sorted, interaction.guild);
    const buffer = Buffer.from(csv, "utf-8");
    const file = new AttachmentBuilder(buffer, { name: `invite-report-${interaction.guild.id}.csv` });

    const top = sorted.slice(0, 5);
    const leaderboard = top
      .map((row, i) => `${i + 1}. <@${row.user_id}> — ✅ ${row.real_invites || 0} | ❌ ${row.fake_invites || 0}`)
      .join("\n");

    return interaction.editReply({
      embeds: [
        buildEmbed({
          type: "info",
          title: "تقرير الدعوات",
          description: `أفضل 5 أعضاء:\n${leaderboard}\n\nالتقرير الكامل مرفق كملف CSV.`
        })
      ],
      files: [file]
    });
  }
};
