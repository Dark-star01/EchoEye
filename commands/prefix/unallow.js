const db = require("../../db");
const cache = require("../../cache");
const logger = require("../../logger");

module.exports = {
  name: "unallow",
  aliases: ["إلغاء_السماح"],
  ownerOnly: true,
  adminOnly: false,
  async execute(client, message, args) {
    const guildId = args[0]?.replace(/[^\d]/g, "");
    if (!guildId) return message.reply("اكتب ID السيرفر بعد الأمر.");

    await db.unallowGuild(guildId);
    cache.allowedGuilds.delete(guildId);
    cache.guildSettings.delete(guildId);
    cache.inviteCache.delete(guildId);

    const guild = client.guilds.cache.get(guildId);
    if (guild) {
      try { await guild.leave(); } catch (_) {}
    }

    await logger.warn("Guild Unallowed", `Guild ${guildId} was removed from allowed list`, {
      By: message.author.tag
    });

    return message.reply(`تم إلغاء السماح للسيرفر: \`${guildId}\``);
  }
};
