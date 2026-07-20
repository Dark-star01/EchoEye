const { PermissionsBitField, ChannelType } = require("discord.js");

function daysSince(timestamp) {
  return Math.floor((Date.now() - new Date(timestamp).getTime()) / 86400000);
}

function getAccountAgeDays(user) {
  return daysSince(user.createdAt);
}

function isAdminOrOwner(message, ownerId) {
  if (!message.member) return false;
  if (message.author.id === ownerId) return true;
  return message.member.permissions.has(PermissionsBitField.Flags.Administrator);
}

// يقبل: يونيكود عادي (😀) أو إيموجي مخصص <:name:id> أو متحرك <a:name:id>
// يخزن النص الخام زي ما هو (المطابقة الفعلية تصير بدالة emojiMatches وقت الحاجة)
function normalizeEmoji(value) {
  if (!value) return null;
  const raw = String(value).trim();
  return raw || null;
}

// يفكك النص الخام المخزن ويطلع {id, name} عشان يقارنها بإيموجي الرياكشن الحقيقي
function parseStoredEmoji(stored) {
  if (!stored) return null;
  const customMatch = stored.match(/^<a?:(\w+):(\d+)>$/);
  if (customMatch) return { id: customMatch[2], name: customMatch[1] };
  return { id: null, name: stored };
}

function emojiMatches(reactionEmoji, storedRaw) {
  const parsed = parseStoredEmoji(storedRaw);
  if (!parsed) return false;
  if (parsed.id) return reactionEmoji.id === parsed.id;
  return reactionEmoji.name === parsed.name;
}

function resolveChannel(message, raw) {
  if (!message.guild || !raw) return null;
  const mentionMatch = raw.match(/^<#(\d+)>$/);
  const id = mentionMatch ? mentionMatch[1] : raw.replace(/[^\d]/g, "");
  return message.guild.channels.cache.get(id) || null;
}

function resolveMember(message, raw) {
  if (!message.guild || !raw) return null;
  const mentionMatch = raw.match(/^<@!?(\d+)>$/);
  const id = mentionMatch ? mentionMatch[1] : raw.replace(/[^\d]/g, "");
  return message.guild.members.cache.get(id) || null;
}

function safeChunk(text, max = 1900) {
  const str = String(text || "");
  if (str.length <= max) return [str];
  const out = [];
  for (let i = 0; i < str.length; i += max) out.push(str.slice(i, i + max));
  return out;
}

function formatStats(stats) {
  const real = stats?.real_invites || 0;
  const fake = stats?.fake_invites || 0;
  return { real, fake, total: real + fake };
}

module.exports = {
  daysSince,
  getAccountAgeDays,
  isAdminOrOwner,
  normalizeEmoji,
  emojiMatches,
  resolveChannel,
  resolveMember,
  safeChunk,
  formatStats
};
