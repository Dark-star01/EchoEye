const { SlashCommandBuilder } = require("discord.js");
const db = require("../../db");
const cache = require("../../cache");
const logger = require("../../logger");
const { buildEmbed } = require("../../embeds");

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("إدارة إنذارات الأعضاء (خاص بالدعوات الوهمية)")
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("إعطاء إنذار لعضو")
        .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
        .addStringOption((opt) => opt.setName("reason").setDescription("السبب (اختياري)"))
    )
    .addSubcommand((sub) =>
      sub
        .setName("show")
        .setDescription("عرض عدد إنذارات عضو")
        .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName("reset")
        .setDescription("تصفير إنذارات عضو يدوياً")
        .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
    ),

  async execute(client, interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    const target = interaction.options.getUser("member");

    if (sub === "show") {
      const warning = await db.getWarning(guildId, target.id);
      return interaction.reply({
        embeds: [
          buildEmbed({
            type: "info",
            title: "إنذارات العضو",
            description: `<@${target.id}>`,
            fields: [
              { name: "عدد الإنذارات", value: `${warning.count}`, inline: true },
              { name: "آخر سبب", value: warning.last_reason || "—", inline: true }
            ]
          })
        ]
      });
    }

    if (sub === "reset") {
      await db.resetWarning(guildId, target.id);
      await logger.info("Warning Reset", `تم تصفير إنذارات ${target.tag} يدوياً`, {
        Guild: interaction.guild.name,
        GuildID: guildId,
        Member: target.tag,
        By: interaction.user.tag
      });
      return interaction.reply({
        embeds: [buildEmbed({ type: "success", title: "تم التصفير", description: `تم تصفير إنذارات <@${target.id}>.` })]
      });
    }

    if (sub === "add") {
      const reason = interaction.options.getString("reason") || "غير محدد";
      const settings = cache.guildSettings.get(guildId) || (await db.getGuildSettings(guildId));
      const threshold = settings.warning_threshold || client.config.defaultWarningThreshold;

      const warning = await db.incrementWarning(guildId, target.id, reason);

      await logger.warn("Member Warned", `تم إعطاء إنذار لـ ${target.tag}`, {
        Guild: interaction.guild.name,
        GuildID: guildId,
        Member: target.tag,
        Reason: reason,
        Count: `${warning.count}/${threshold}`,
        By: interaction.user.tag
      });

      if (warning.count >= threshold) {
        await db.deleteInviteStats(guildId, target.id).catch(() => {});
        await db.resetWarning(guildId, target.id).catch(() => {});

        await logger.warn("Invite Record Reset", `تم مسح سجل دعوات ${target.tag} بعد الوصول لحد الإنذارات`, {
          Guild: interaction.guild.name,
          GuildID: guildId,
          Member: target.tag,
          Threshold: `${threshold}`
        });

        return interaction.reply({
          embeds: [
            buildEmbed({
              type: "warn",
              title: "تم الوصول لحد الإنذارات",
              description:
                `تم إعطاء إنذار لـ <@${target.id}> (${warning.count}/${threshold}).\n` +
                `⚠️ تم الوصول للحد الأقصى — تم **مسح سجل الدعوات** الخاص به وتصفير الإنذارات.`
            })
          ]
        });
      }

      return interaction.reply({
        embeds: [
          buildEmbed({
            type: "warn",
            title: "تم إعطاء إنذار",
            description:
              `<@${target.id}>` +
              (warning.count === threshold - 1
                ? `\n\n⚠️ **تنبيه:** إنذار واحد إضافي وسيتم مسح سجل دعواته تلقائياً.`
                : ""),
            fields: [
              { name: "السبب", value: reason, inline: true },
              { name: "العدد", value: `${warning.count}/${threshold}`, inline: true }
            ]
          })
        ]
      });
    }
  }
};
