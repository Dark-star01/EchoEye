const logger = require("../logger");
const db = require("../db");
const cache = require("../cache");
const { getAccountAgeDays, emojiMatches } = require("../utils");
const { buildEmbed } = require("../embeds");

module.exports = {
  name: "messageReactionAdd",
  async execute(client, reaction, user) {
    try {
      if (user.bot) return;
      if (reaction.partial) await reaction.fetch().catch(() => null);
      if (reaction.message.partial) await reaction.message.fetch().catch(() => null);

      const message = reaction.message;
      if (!message.guild) return;

      const settings = cache.guildSettings.get(message.guild.id) || (await db.getGuildSettings(message.guild.id).catch(() => null));
      if (!settings || !settings.enabled || !settings.reaction_channel_id) return;
      if (message.channel.id !== settings.reaction_channel_id) return;

      // لو فيه إيموجي محدد بالإعدادات (بأي وضع، auto أو manual) لازم يطابقه
      // لو ما فيه إيموجي محدد، يقبل أي إيموجي بهذا الروم
      if (settings.reaction_emoji && !emojiMatches(reaction.emoji, settings.reaction_emoji)) {
        return;
      }

      const member = await message.guild.members.fetch(user.id).catch(() => null);
      if (!member) return;

      const age = getAccountAgeDays(user);
      const minAge = settings.minimum_account_age_days || client.config.defaultMinAccountAgeDays;

      if (age < minAge) {
        await reaction.users.remove(user.id).catch(() => {});

        const dmEmbed = buildEmbed({
          type: "error",
          title: "تم رفض تصويتك",
          description: settings.dm_message || client.config.defaultDmMessage,
          fields: [
            { name: "🛡️ السيرفر", value: message.guild.name, inline: true },
            { name: "📅 الحد الأدنى المطلوب", value: `${minAge} يوم`, inline: true },
            { name: "👤 عمر حسابك", value: `${age} يوم`, inline: true }
          ]
        });

        await user.send({ embeds: [dmEmbed] }).catch(() => {});
        await logger.info("Reaction Rejected", `${user.tag} was rejected`, {
          Guild: message.guild.name,
          GuildID: message.guild.id,
          ChannelID: message.channel.id,
          AccountAgeDays: String(age)
        });
      }
    } catch (error) {
      await logger.error("Reaction Check Failed", error.message, {
        Stack: error.stack || "No stack"
      });
    }
  }
};
