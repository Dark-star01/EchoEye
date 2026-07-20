const logger = require("../logger");

module.exports = {
  name: "guildDelete",
  async execute(client, guild) {
    client.cacheStore.guildSettings.delete(guild.id);
    client.cacheStore.inviteCache.delete(guild.id);
    await logger.warn("Guild Left", `Left guild ${guild.name}`, {
      GuildID: guild.id
    });
  }
};
