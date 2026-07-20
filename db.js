const { createClient } = require("@supabase/supabase-js");
const config = require("./config");

if (!config.supabaseUrl || !config.supabaseKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
}

const supabase = createClient(config.supabaseUrl, config.supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});

async function mustOk(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

async function getAllowedGuilds() {
  return mustOk(supabase.from("allowed_guilds").select("guild_id"));
}

async function isAllowedGuild(guildId) {
  const { data, error } = await supabase
    .from("allowed_guilds")
    .select("guild_id")
    .eq("guild_id", guildId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

async function allowGuild(guildId, addedBy) {
  return mustOk(
    supabase.from("allowed_guilds").upsert({
      guild_id: guildId,
      added_by: addedBy,
      created_at: new Date().toISOString()
    })
  );
}

async function unallowGuild(guildId) {
  return mustOk(supabase.from("allowed_guilds").delete().eq("guild_id", guildId));
}

async function getGuildSettings(guildId) {
  const { data, error } = await supabase
    .from("guild_settings")
    .select("*")
    .eq("guild_id", guildId)
    .maybeSingle();
  if (error) throw error;

  return (
    data || {
      guild_id: guildId,
      minimum_account_age_days: config.defaultMinAccountAgeDays,
      reaction_mode: "manual",
      reaction_channel_id: null,
      reaction_emoji: null,
      dm_message: config.defaultDmMessage,
      enabled: true,
      warning_threshold: config.defaultWarningThreshold
    }
  );
}

async function upsertGuildSettings(guildId, patch) {
  const current = await getGuildSettings(guildId);
  const next = {
    guild_id: guildId,
    minimum_account_age_days:
      patch.minimum_account_age_days ?? current.minimum_account_age_days ?? config.defaultMinAccountAgeDays,
    reaction_mode: patch.reaction_mode ?? current.reaction_mode ?? "manual",
    reaction_channel_id: patch.reaction_channel_id ?? current.reaction_channel_id ?? null,
    reaction_emoji: patch.reaction_emoji ?? current.reaction_emoji ?? null,
    dm_message: patch.dm_message ?? current.dm_message ?? config.defaultDmMessage,
    enabled: patch.enabled ?? current.enabled ?? true,
    warning_threshold: patch.warning_threshold ?? current.warning_threshold ?? config.defaultWarningThreshold,
    updated_at: new Date().toISOString()
  };

  // ملاحظة: Supabase يرجّع data = null بعد upsert() افتراضياً بدون .select()
  // فنرجّع كائن "next" نفسه اللي أكيد إنه هو المخزّن فعلياً، بدل الاعتماد على رد الاستعلام
  await mustOk(supabase.from("guild_settings").upsert(next));
  return next;
}

async function getInviteCache(guildId) {
  const { data, error } = await supabase
    .from("invite_cache")
    .select("*")
    .eq("guild_id", guildId);
  if (error) throw error;
  return data || [];
}

async function replaceInviteCache(guildId, invites) {
  await mustOk(supabase.from("invite_cache").delete().eq("guild_id", guildId));

  const rows = invites.map((invite) => ({
    guild_id: guildId,
    invite_code: invite.code,
    inviter_id: invite.inviter?.id || null,
    uses: invite.uses || 0,
    updated_at: new Date().toISOString()
  }));

  if (rows.length > 0) {
    await mustOk(supabase.from("invite_cache").insert(rows));
  }
}

async function upsertSingleInviteCache(guildId, invite) {
  return mustOk(
    supabase.from("invite_cache").upsert({
      guild_id: guildId,
      invite_code: invite.code,
      inviter_id: invite.inviter?.id || null,
      uses: invite.uses || 0,
      updated_at: new Date().toISOString()
    })
  );
}

async function deleteInviteCache(guildId, inviteCode) {
  return mustOk(
    supabase.from("invite_cache").delete().match({
      guild_id: guildId,
      invite_code: inviteCode
    })
  );
}

async function getInviteStats(guildId, userId) {
  const { data, error } = await supabase
    .from("invite_stats")
    .select("*")
    .eq("guild_id", guildId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data || { guild_id: guildId, user_id: userId, real_invites: 0, fake_invites: 0 };
}

async function addInviteStat(guildId, userId, type) {
  const current = await getInviteStats(guildId, userId);
  const patch = {
    guild_id: guildId,
    user_id: userId,
    real_invites: current.real_invites || 0,
    fake_invites: current.fake_invites || 0,
    updated_at: new Date().toISOString()
  };

  if (type === "real") patch.real_invites += 1;
  if (type === "fake") patch.fake_invites += 1;

  return mustOk(supabase.from("invite_stats").upsert(patch));
}

async function deleteInviteStats(guildId, userId) {
  return mustOk(
    supabase.from("invite_stats").delete().match({
      guild_id: guildId,
      user_id: userId
    })
  );
}

async function getWarning(guildId, userId) {
  const { data, error } = await supabase
    .from("warnings")
    .select("*")
    .eq("guild_id", guildId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data || { guild_id: guildId, user_id: userId, count: 0, last_reason: null };
}

async function incrementWarning(guildId, userId, reason) {
  const current = await getWarning(guildId, userId);
  const next = {
    guild_id: guildId,
    user_id: userId,
    count: (current.count || 0) + 1,
    last_reason: reason || null,
    updated_at: new Date().toISOString()
  };
  await mustOk(supabase.from("warnings").upsert(next));
  return next;
}

async function resetWarning(guildId, userId) {
  return mustOk(
    supabase.from("warnings").upsert({
      guild_id: guildId,
      user_id: userId,
      count: 0,
      last_reason: null,
      updated_at: new Date().toISOString()
    })
  );
}

async function addToBlacklist(guildId, userId, reason, addedBy) {
  return mustOk(
    supabase.from("blacklist").upsert({
      guild_id: guildId,
      user_id: userId,
      reason: reason || null,
      added_by: addedBy,
      created_at: new Date().toISOString()
    })
  );
}

async function removeFromBlacklist(guildId, userId) {
  return mustOk(
    supabase.from("blacklist").delete().match({
      guild_id: guildId,
      user_id: userId
    })
  );
}

async function isBlacklisted(guildId, userId) {
  const { data, error } = await supabase
    .from("blacklist")
    .select("user_id")
    .eq("guild_id", guildId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

async function getBlacklist(guildId) {
  const { data, error } = await supabase.from("blacklist").select("*").eq("guild_id", guildId);
  if (error) throw error;
  return data || [];
}

async function getAllInviteStats(guildId) {
  const { data, error } = await supabase.from("invite_stats").select("*").eq("guild_id", guildId);
  if (error) throw error;
  return data || [];
}

module.exports = {
  isAllowedGuild,
  allowGuild,
  unallowGuild,
  getAllowedGuilds,
  getGuildSettings,
  upsertGuildSettings,
  getInviteCache,
  replaceInviteCache,
  upsertSingleInviteCache,
  deleteInviteCache,
  getInviteStats,
  addInviteStat,
  getAllInviteStats,
  deleteInviteStats,
  getWarning,
  incrementWarning,
  resetWarning,
  addToBlacklist,
  removeFromBlacklist,
  isBlacklisted,
  getBlacklist
};
