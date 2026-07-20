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

function normalizeEmoji(value) {
  if (!value) return null;
  return String(value).trim();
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
  resolveChannel,
  resolveMember,
  safeChunk,
  formatStats
};
