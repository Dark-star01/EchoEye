const logger = require("../logger");
const db = require("../db");
const cache = require("../cache");
const { getAccountAgeDays } = require("../utils");
const { fetchInvitesDeduped } = require("../inviteFetcher");

module.exports = {
  name: "guildMemberAdd",
  async execute(client, member) {
    const guildId = member.guild.id;
    if (!cache.allowedGuilds.has(guildId)) return;

    const blacklisted = await db.isBlacklisted(guildId, member.id).catch(() => false);
    if (blacklisted) {
      await member.kick("Blacklisted member attempted to rejoin").catch(() => {});
      await logger.warn("Blacklisted Member Blocked", `تم منع ${member.user.tag} من الدخول (بالقائمة السوداء)`, {
        Guild: member.guild.name,
        GuildID: guildId
      });
      return;
    }

    let currentInvites;
    try {
      currentInvites = await fetchInvitesDeduped(member.guild);
    } catch (error) {
      await logger.warn("Invite Fetch Failed", error.message, {
        Guild: member.guild.name,
        GuildID: guildId
      });
      return;
    }

    const previous = cache.inviteCache.get(guildId) || new Map();
    let usedInvite = null;

    for (const invite of currentInvites.values()) {
      const before = previous.get(invite.code)?.uses ?? 0;
      if ((invite.uses || 0) > before) {
        usedInvite = invite;
        break;
      }
    }

    cache.inviteCache.set(
      guildId,
      new Map(currentInvites.map((invite) => [invite.code, { inviterId: invite.inviter?.id || null, uses: invite.uses || 0 }]))
    );
    await db.replaceInviteCache(member.guild.id, currentInvites).catch(() => {});

    if (!usedInvite?.inviter?.id) return;

    const settings = cache.guildSettings.get(guildId) || (await db.getGuildSettings(guildId).catch(() => null));
    const minAge = settings?.minimum_account_age_days || client.config.defaultMinAccountAgeDays;
    const age = getAccountAgeDays(member.user);

    const isFake = age < minAge;
    const type = isFake ? "fake" : "real";

    await db.addInviteStat(guildId, usedInvite.inviter.id, type).catch(() => {});

    await logger.info("Member Joined", `${member.user.tag} joined via ${usedInvite.inviter.tag}`, {
      Guild: member.guild.name,
      GuildID: guildId,
      Inviter: usedInvite.inviter.tag,
      AccountAgeDays: String(age),
      Result: isFake ? "Fake" : "Real"
    });
  }
};
