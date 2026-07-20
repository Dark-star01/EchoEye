const logger = require("../logger");
const db = require("../db");
const cache = require("../cache");

module.exports = {
  name: "guildCreate",
  async execute(client, guild) {
    const isMainGuild = guild.id === client.config.mainGuildId;
    const allowed = isMainGuild || cache.allowedGuilds.has(guild.id) || (await db.isAllowedGuild(guild.id).catch(() => false));

    if (!allowed) {
      await logger.warn("Guild Joined", `Leaving unauthorized guild ${guild.name}`, {
        GuildID: guild.id
      });
      try { await guild.leave(); } catch (_) {}
      return;
    }

    cache.allowedGuilds.add(guild.id);
    if (isMainGuild) {
      await db.allowGuild(guild.id, "system:main_guild").catch(() => {});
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
      await logger.warn("Guild Cache Init Failed", error.message, {
        Guild: guild.name,
        GuildID: guild.id
      });
    }

    await logger.info("Guild Ready", `Authorized guild joined: ${guild.name}`, {
      GuildID: guild.id
    });
  }
};
