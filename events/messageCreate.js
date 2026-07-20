const logger = require("../logger");
const db = require("../db");
const cache = require("../cache");

module.exports = {
  name: "messageCreate",
  async execute(client, message) {
    if (!message.guild || message.author.bot) return;

    const settings = cache.guildSettings.get(message.guild.id) || (await db.getGuildSettings(message.guild.id).catch(() => null));
    if (settings && settings.enabled && settings.reaction_mode === "auto" && settings.reaction_channel_id === message.channel.id) {
      if (settings.reaction_emoji) {
        try {
          await message.react(settings.reaction_emoji);
        } catch (error) {
          await logger.warn("Auto React Failed", error.message, {
            GuildID: message.guild.id,
            ChannelID: message.channel.id
          });
        }
      }
    }

    // بعد هذه النقطة: فقط أوامر الأونر (prefix) - allow / unallow
    const prefix = client.config.prefix || "!";
    if (!message.content.startsWith(prefix)) return;

    const raw = message.content.slice(prefix.length).trim();
    if (!raw) return;

    const args = raw.split(/\s+/);
    const commandName = args.shift().toLowerCase();
    const command = client.commands.get(commandName) || [...client.commands.values()].find((cmd) => (cmd.aliases || []).includes(commandName));
    if (!command) return;

    const isOwner = message.author.id === client.config.ownerId;

    if (command.ownerOnly && !isOwner) {
      await logger.warn("Unauthorized Owner Command Attempt", `${message.author.tag} حاول استخدام أمر ${command.name}`, {
        GuildID: message.guild.id,
        UserID: message.author.id,
        Command: command.name
      });
      return;
    }

    try {
      await command.execute(client, message, args, { settings, isOwner });
    } catch (error) {
      await logger.error("Command Error", error.message, {
        GuildID: message.guild.id,
        ChannelID: message.channel.id,
        UserID: message.author.id,
        Command: command.name
      });
      await message.reply("صار خطأ أثناء تنفيذ الأمر.").catch(() => {});
    }
  }
};
