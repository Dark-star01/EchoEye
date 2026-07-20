const logger = require("../logger");
const db = require("../db");
const cache = require("../cache");

module.exports = {
  name: "ready",
  once: true,
  async execute(client) {
    await logger.info("Bot Started", `Logged in as ${client.user.tag}`, {
      Guilds: client.guilds.cache.size,
      Owner: client.config.ownerId || "not set"
    });

    const allowed = await db.getAllowedGuilds();
    cache.allowedGuilds.clear();
    for (const row of allowed || []) cache.allowedGuilds.add(row.guild_id);

    // السيرفر الرئيسي مسموح دايماً، حتى لو ما كان مسجل بقاعدة البيانات
    const mainGuildId = client.config.mainGuildId;
    if (mainGuildId && !cache.allowedGuilds.has(mainGuildId)) {
      cache.allowedGuilds.add(mainGuildId);
      await db.allowGuild(mainGuildId, "system:main_guild").catch(() => {});
    }

    for (const guild of client.guilds.cache.values()) {
      if (!cache.allowedGuilds.has(guild.id)) {
        await logger.warn("Unauthorized Guild", `Leaving ${guild.name}`, {
          GuildID: guild.id
        });
        try { await guild.leave(); } catch (_) {}
        continue;
      }

      try {
        const settings = await db.getGuildSettings(guild.id);
        cache.guildSettings.set(guild.id, settings);

        const invites = await guild.invites.fetch();
        cache.inviteCache.set(
          guild.id,
          new Map(invites.map((invite) => [invite.code, { inviterId: invite.inviter?.id || null, uses: invite.uses || 0 }]))
        );
        await db.replaceInviteCache(guild.id, invites);
      } catch (error) {
        await logger.warn("Guild Cache Load Failed", error.message, {
          Guild: guild.name,
          GuildID: guild.id
        });
      }
    }
  }
};
