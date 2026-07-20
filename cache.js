module.exports = {
  allowedGuilds: new Set(),
  guildSettings: new Map(),
  inviteCache: new Map(),
  // يمنع تكرار استدعاء invites.fetch() لنفس السيرفر لو صار انضمام أعضاء بنفس اللحظة
  pendingInviteFetch: new Map(),
  // تخزين آخر وقت استخدام أمر لكل (user+command) لأجل نظام cooldown
  commandCooldowns: new Map()
};
