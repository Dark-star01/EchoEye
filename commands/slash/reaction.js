const { SlashCommandBuilder, ChannelType } = require("discord.js");
const db = require("../../db");
const cache = require("../../cache");
const { normalizeEmoji } = require("../../utils");
const { buildEmbed } = require("../../embeds");

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName("reaction")
    .setDescription("إدارة نظام الرياكشن")
    .addSubcommand((sub) => sub.setName("show").setDescription("عرض إعدادات الرياكشن الحالية"))
    .addSubcommand((sub) => sub.setName("clear").setDescription("إيقاف إعدادات الرياكشن"))
    .addSubcommand((sub) =>
      sub
        .setName("set")
        .setDescription("ضبط روم ووضع الرياكشن")
        .addChannelOption((opt) =>
          opt
            .setName("channel")
            .setDescription("الروم")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("mode")
            .setDescription("الوضع")
            .setRequired(true)
            .addChoices({ name: "auto", value: "auto" }, { name: "manual", value: "manual" })
        )
        .addStringOption((opt) => opt.setName("emoji").setDescription("الإيموجي (لوضع auto)"))
    )
    .addSubcommand((sub) =>
      sub
        .setName("mode")
        .setDescription("تغيير وضع الرياكشن")
        .addStringOption((opt) =>
          opt
            .setName("value")
            .setDescription("الوضع")
            .setRequired(true)
            .addChoices({ name: "auto", value: "auto" }, { name: "manual", value: "manual" })
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("channel")
        .setDescription("تغيير روم الرياكشن")
        .addChannelOption((opt) =>
          opt
            .setName("value")
            .setDescription("الروم")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("emoji")
        .setDescription("تغيير إيموجي الرياكشن")
        .addStringOption((opt) => opt.setName("value").setDescription("الإيموجي").setRequired(true))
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
            title: "إعدادات الرياكشن",
            fields: [
              { name: "الوضع", value: settings.reaction_mode, inline: true },
              { name: "الروم", value: settings.reaction_channel_id ? `<#${settings.reaction_channel_id}>` : "غير محدد", inline: true },
              { name: "الإيموجي", value: settings.reaction_emoji || "غير محدد", inline: true },
              { name: "مفعل", value: settings.enabled ? "نعم ✅" : "لا ❌", inline: true }
            ]
          })
        ]
      });
    }

    if (sub === "clear") {
      const next = await db.upsertGuildSettings(guildId, {
        reaction_channel_id: null,
        reaction_emoji: null,
        reaction_mode: "manual"
      });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [buildEmbed({ type: "warn", title: "تم الإيقاف", description: "تم إيقاف إعدادات الرياكشن." })]
      });
    }

    if (sub === "set") {
      const channel = interaction.options.getChannel("channel");
      const mode = interaction.options.getString("mode");
      const emoji = normalizeEmoji(interaction.options.getString("emoji"));

      const next = await db.upsertGuildSettings(guildId, {
        reaction_channel_id: channel.id,
        reaction_mode: mode,
        reaction_emoji: mode === "auto" ? (emoji || "✅") : (emoji || null)
      });
      cache.guildSettings.set(guildId, next);

      return interaction.reply({
        embeds: [
          buildEmbed({
            type: "success",
            title: "تم الحفظ",
            fields: [
              { name: "الروم", value: `${channel}`, inline: true },
              { name: "الوضع", value: mode, inline: true },
              { name: "الإيموجي", value: next.reaction_emoji || "غير محدد", inline: true }
            ]
          })
        ]
      });
    }

    if (sub === "mode") {
      const mode = interaction.options.getString("value");
      const next = await db.upsertGuildSettings(guildId, { reaction_mode: mode });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [buildEmbed({ type: "success", title: "تم التغيير", description: `الوضع الجديد: **${mode}**` })]
      });
    }

    if (sub === "channel") {
      const channel = interaction.options.getChannel("value");
      const next = await db.upsertGuildSettings(guildId, { reaction_channel_id: channel.id });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [buildEmbed({ type: "success", title: "تم الحفظ", description: `الروم الجديد: ${channel}` })]
      });
    }

    if (sub === "emoji") {
      const emoji = normalizeEmoji(interaction.options.getString("value"));
      const next = await db.upsertGuildSettings(guildId, { reaction_emoji: emoji });
      cache.guildSettings.set(guildId, next);
      return interaction.reply({
        embeds: [buildEmbed({ type: "success", title: "تم الحفظ", description: `الإيموجي الجديد: ${emoji}` })]
      });
    }
  }
};
