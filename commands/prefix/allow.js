const db = require("../../db");
const cache = require("../../cache");
const logger = require("../../logger");
const { safeChunk } = require("../../utils");

module.exports = {
  name: "allow",
  aliases: ["مسموح"],
  ownerOnly: true,
  adminOnly: false,
  async execute(client, message, args) {
    const guildId = args[0]?.replace(/[^\d]/g, "");
    if (!guildId) return message.reply("اكتب ID السيرفر بعد الأمر.");

    await db.allowGuild(guildId, message.author.id);
    cache.allowedGuilds.add(guildId);

    const guild = client.guilds.cache.get(guildId);
    if (guild) {
      try {
        const settings = await db.getGuildSettings(guildId);
        cache.guildSettings.set(guildId, settings);
      } catch (_) {}
    }

    await logger.info("Guild Allowed", `Guild ${guildId} was allowed`, {
      By: message.author.tag
    });

    return message.reply(`تم السماح للسيرفر: \`${guildId}\``);
  }
};
