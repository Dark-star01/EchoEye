const db = require("../db");

module.exports = {
  name: "inviteCreate",
  async execute(client, invite) {
    if (!invite?.guild?.id) return;
    const guildId = invite.guild.id;
    const map = client.cacheStore.inviteCache.get(guildId) || new Map();
    map.set(invite.code, { inviterId: invite.inviter?.id || null, uses: invite.uses || 0 });
    client.cacheStore.inviteCache.set(guildId, map);
    await db.upsertSingleInviteCache(guildId, invite).catch(() => {});
  }
};
