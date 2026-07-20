const cache = require("./cache");

// يجلب دعوات السيرفر، ولو فيه طلب شغّال حالياً لنفس السيرفر يستنى نتيجته
// بدل ما يسوي طلب API جديد -> يقلل الضغط على Rate Limit وقت دخول أعضاء بنفس اللحظة
async function fetchInvitesDeduped(guild) {
  const guildId = guild.id;

  if (cache.pendingInviteFetch.has(guildId)) {
    return cache.pendingInviteFetch.get(guildId);
  }

  const promise = guild.invites.fetch().finally(() => {
    cache.pendingInviteFetch.delete(guildId);
  });

  cache.pendingInviteFetch.set(guildId, promise);
  return promise;
}

module.exports = { fetchInvitesDeduped };
