const logger = require("../logger");
const cache = require("../cache");
const db = require("../db");
const { buildEmbed } = require("../embeds");

const COOLDOWN_MS = 3000; // 3 ثواني بين كل استخدام لنفس الأمر لنفس المستخدم

module.exports = {
  name: "interactionCreate",
  async execute(client, interaction) {
    if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith("settings_dm_modal:")) {
        const guildId = interaction.customId.split(":")[1];
        const text = interaction.fields.getTextInputValue("dm_text").trim();

        if (!text) {
          return interaction.reply({
            embeds: [buildEmbed({ type: "error", title: "خطأ", description: "لازم تكتب نص الرسالة." })],
            ephemeral: true
          });
        }

        try {
          const next = await db.upsertGuildSettings(guildId, { dm_message: text });
          cache.guildSettings.set(guildId, next);

          return interaction.reply({
            embeds: [
              buildEmbed({
                type: "success",
                title: "تم التحديث",
                description: "تم حفظ رسالة الرفض الخاصة الجديدة:\n\n" + text
              })
            ],
            ephemeral: true
          });
        } catch (error) {
          await logger.error("DM Message Modal Save Failed", error.message, { GuildID: guildId });
          return interaction.reply({
            embeds: [buildEmbed({ type: "error", title: "خطأ", description: "صار خطأ أثناء الحفظ." })],
            ephemeral: true
          });
        }
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;
    if (!interaction.guild) {
      return interaction.reply({
        embeds: [buildEmbed({ type: "error", title: "غير متاح", description: "هذا الأمر يعمل فقط داخل السيرفر." })],
        ephemeral: true
      });
    }

    const command = client.slashCommands.get(interaction.commandName);
    if (!command) return;

    const isOwner = interaction.user.id === client.config.ownerId;
    const isAdmin = isOwner || interaction.memberPermissions?.has("Administrator");

    if (command.adminOnly && !isAdmin) {
      return interaction.reply({
        embeds: [buildEmbed({ type: "error", title: "صلاحية غير كافية", description: "هذا الأمر يحتاج صلاحية أدمن." })],
        ephemeral: true
      });
    }

    if (command.adminOnly) {
      const key = `${interaction.user.id}:${interaction.commandName}`;
      const last = cache.commandCooldowns.get(key) || 0;
      const now = Date.now();
      const remaining = COOLDOWN_MS - (now - last);

      if (remaining > 0) {
        return interaction.reply({
          embeds: [
            buildEmbed({
              type: "warn",
              title: "الرجاء الانتظار",
              description: `استنى **${(remaining / 1000).toFixed(1)}** ثانية قبل استخدام هذا الأمر مرة ثانية.`
            })
          ],
          ephemeral: true
        });
      }

      cache.commandCooldowns.set(key, now);
    }

    try {
      await command.execute(client, interaction, { isOwner, isAdmin });
    } catch (error) {
      await logger.error("Slash Command Error", error.message, {
        GuildID: interaction.guild.id,
        ChannelID: interaction.channelId,
        UserID: interaction.user.id,
        Command: interaction.commandName
      });

      const payload = {
        embeds: [buildEmbed({ type: "error", title: "خطأ", description: "صار خطأ أثناء تنفيذ الأمر." })],
        ephemeral: true
      };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
  }
};
