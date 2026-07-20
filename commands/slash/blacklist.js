const { SlashCommandBuilder } = require("discord.js");
const db = require("../../db");
const logger = require("../../logger");
const { buildEmbed } = require("../../embeds");

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName("blacklist")
    .setDescription("إدارة القائمة السوداء للسيرفر")
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("إضافة عضو للقائمة السوداء")
        .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
        .addStringOption((opt) => opt.setName("reason").setDescription("السبب (اختياري)"))
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("إزالة عضو من القائمة السوداء")
        .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
    )
    .addSubcommand((sub) => sub.setName("list").setDescription("عرض القائمة السوداء")),

  async execute(client, interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === "add") {
      const target = interaction.options.getUser("member");
      const reason = interaction.options.getString("reason") || "غير محدد";

      await db.addToBlacklist(guildId, target.id, reason, interaction.user.id);

      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (member) {
        await member.kick(`Blacklisted: ${reason}`).catch(() => {});
      }

      await logger.warn("Member Blacklisted", `تم إضافة ${target.tag} للقائمة السوداء`, {
        Guild: interaction.guild.name,
        GuildID: guildId,
        Member: target.tag,
        Reason: reason,
        By: interaction.user.tag
      });

      return interaction.reply({
        embeds: [
          buildEmbed({
            type: "warn",
            title: "تمت الإضافة للقائمة السوداء",
            description: `<@${target.id}>`,
            fields: [{ name: "السبب", value: reason }]
          })
        ]
      });
    }

    if (sub === "remove") {
      const target = interaction.options.getUser("member");
      await db.removeFromBlacklist(guildId, target.id);

      await logger.info("Member Removed From Blacklist", `تم إزالة ${target.tag} من القائمة السوداء`, {
        Guild: interaction.guild.name,
        GuildID: guildId,
        Member: target.tag,
        By: interaction.user.tag
      });

      return interaction.reply({
        embeds: [buildEmbed({ type: "success", title: "تمت الإزالة", description: `تم إزالة <@${target.id}> من القائمة السوداء.` })]
      });
    }

    if (sub === "list") {
      const rows = await db.getBlacklist(guildId);
      if (rows.length === 0) {
        return interaction.reply({
          embeds: [buildEmbed({ type: "info", title: "القائمة السوداء", description: "لا يوجد أعضاء بالقائمة السوداء حالياً." })]
        });
      }

      const lines = rows.map((row) => `• <@${row.user_id}> — ${row.reason || "غير محدد"}`).join("\n");
      return interaction.reply({
        embeds: [buildEmbed({ type: "info", title: "القائمة السوداء", description: lines.slice(0, 4000) })]
      });
    }
  }
};
