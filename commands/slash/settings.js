const { SlashCommandBuilder } = require("discord.js");
const db = require("../../db");
const cache = require("../../cache");
const { buildEmbed } = require("../../embeds");

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName("settings")
    .setDescription("إدارة إعدادات السيرفر")
    .addSubcommand((sub) => sub.setName("show").setDescription("عرض الإعدادات الحالية"))
    .addSubcommand((sub) =>
      sub
        .setName("age")
        .setDescription("تحديد الحد الأدنى لعمر الحساب بالأيام")
        .addIntegerOption((opt) =>
          opt.setName("days").setDescription("عدد الأيام").setRequired(true).setMinValue(1)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("dm")
        .setDescription("تحديد نص الرسالة الخاصة عند الرفض")
        .addStringOption((opt) => opt.setName("text").setDescription("نص الرسالة").setRequired(true))
    )
    .addSubcommand((sub) => sub.setName("enable").setDescription("تفعيل النظام"))
    .addSubcommand((sub) => sub.setName("disable").setDescription("تعطيل النظام"))
    .addSubcommand((sub) =>
      sub
        .setName("warn")
        .setDescription("تحديد عدد الإنذارات قبل مسح سجل الدعوات")
        .addIntegerOption((opt) =>
          opt.setName("count").setDescription("عدد الإنذارات").setRequired(true).setMinValue(1)
        )
    ),

  async execute(client, interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    const settings = cache.guildSettings.get(guildId) || (await db.getGuildSettings(guildId));

    if (sub === "show") {
      return interaction.reply({
        embeds: [
          buildEmbed({
            type: "info",
            title: "إعدادات السيرفر",
            fields: [
              { name: "الحد الأدنى لعمر الحساب", value: `${settings.minimum_account_age_days} يوم`, inline: true },
              { name: "الرد الخاص", value: settings.dm_message ? "مفعل" : "غير مفعل", inline: true },
              { name: "النظام", value: settings.enabled ? "مفعل ✅" : "معطل ❌", inline: true },
              { name: "حد الإنذارات", value: `${settings.warning_threshold}`, inline: true }
            ]
          })
        ]
      });
    }

    if (sub === "age") {
      const days = interaction.options.getInteger("days");
      const next = await db.upsertGuildSettings(guildId, { minimum_account_age_days: days });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [buildEmbed({ type: "success", title: "تم الحفظ", description: `الحد الأدنى الجديد: **${days}** يوم.` })]
      });
    }

    if (sub === "dm") {
      const text = interaction.options.getString("text").trim();
      if (!text) {
        return interaction.reply({
          embeds: [buildEmbed({ type: "error", title: "خطأ", description: "اكتب نص الرسالة." })],
          ephemeral: true
        });
      }
      if (text.length > 2000) {
        return interaction.reply({
          embeds: [buildEmbed({ type: "error", title: "خطأ", description: "النص طويل جداً (الحد الأقصى 2000 حرف)." })],
          ephemeral: true
        });
      }
      const next = await db.upsertGuildSettings(guildId, { dm_message: text });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [buildEmbed({ type: "success", title: "تم التحديث", description: "تم تحديث رسالة الرفض الخاصة." })]
      });
    }

    if (sub === "enable") {
      const next = await db.upsertGuildSettings(guildId, { enabled: true });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [buildEmbed({ type: "success", title: "تم التفعيل", description: "تم تفعيل النظام." })]
      });
    }

    if (sub === "disable") {
      const next = await db.upsertGuildSettings(guildId, { enabled: false });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [buildEmbed({ type: "warn", title: "تم التعطيل", description: "تم تعطيل النظام." })]
      });
    }

    if (sub === "warn") {
      const count = interaction.options.getInteger("count");
      const next = await db.upsertGuildSettings(guildId, { warning_threshold: count });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [
          buildEmbed({
            type: "success",
            title: "تم الحفظ",
            description: `عدد الإنذارات قبل مسح سجل الدعوات: **${count}**`
          })
        ]
      });
    }
  }
};
