const logger = require("../logger");
const db = require("../db");
const cache = require("../cache");
const { getAccountAgeDays } = require("../utils");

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

      if (settings.reaction_mode === "auto" && settings.reaction_emoji) {
        const emojiMatch =
          reaction.emoji.id ? reaction.emoji.id === settings.reaction_emoji || reaction.emoji.name === settings.reaction_emoji :
          reaction.emoji.name === settings.reaction_emoji;
        if (!emojiMatch) return;
      }

      const member = await message.guild.members.fetch(user.id).catch(() => null);
      if (!member) return;

      const age = getAccountAgeDays(user);
      const minAge = settings.minimum_account_age_days || client.config.defaultMinAccountAgeDays;

      if (age < minAge) {
        await reaction.users.remove(user.id).catch(() => {});
        await user.send(settings.dm_message || client.config.defaultDmMessage).catch(() => {});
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
