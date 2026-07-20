const { SlashCommandBuilder } = require("discord.js");
const { buildEmbed } = require("../../embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("فحص سرعة استجابة البوت"),

  async execute(client, interaction) {
    const sent = await interaction.reply({ content: "...", fetchReply: true });
    const diff = sent.createdTimestamp - interaction.createdTimestamp;

    return interaction.editReply({
      content: "",
      embeds: [
        buildEmbed({
          type: "info",
          title: "Pong!",
          fields: [
            { name: "زمن الاستجابة", value: `\`${diff}ms\``, inline: true },
            { name: "زمن الـ WebSocket", value: `\`${client.ws.ping}ms\``, inline: true }
          ]
        })
      ]
    });
  }
};
