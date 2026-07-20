const db = require("../db");

module.exports = {
  name: "inviteDelete",
  async execute(client, invite) {
    if (!invite?.guild?.id) return;
    const guildId = invite.guild.id;
    const map = client.cacheStore.inviteCache.get(guildId) || new Map();
    map.delete(invite.code);
    client.cacheStore.inviteCache.set(guildId, map);
    await db.deleteInviteCache(guildId, invite.code).catch(() => {});
  }
};
