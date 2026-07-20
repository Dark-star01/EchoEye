// سكربت تسجيل أوامر Slash عند ديسكورد
// - يشتغل تلقائياً عند بدء تشغيل البوت (index.js -> ready event)
// - أو يدوياً: node deploy-commands.js
const fs = require("fs");
const path = require("path");
const { REST, Routes } = require("discord.js");

async function deployCommands({ token, clientId, guildId, logFn = console.log }) {
  if (!token || !clientId) {
    throw new Error("لازم تحط DISCORD_TOKEN و CLIENT_ID في ملف .env");
  }

  const commandsPath = path.join(__dirname, "commands", "slash");
  const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith(".js"));

  const commands = [];
  for (const file of commandFiles) {
    delete require.cache[require.resolve(path.join(commandsPath, file))];
    const command = require(path.join(commandsPath, file));
    if (command?.data) commands.push(command.data.toJSON());
  }

  const rest = new REST().setToken(token);

  if (guildId) {
    // تسجيل على سيرفر واحد فقط -> يظهر فوراً (أفضل للتطوير والتجربة)
    const data = await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
    logFn(`تم تسجيل ${data.length} أمر Slash على السيرفر ${guildId} بنجاح.`);
    return data;
  }

  // تسجيل عالمي -> يأخذ لحد ساعة عشان يظهر بكل السيرفرات
  const data = await rest.put(Routes.applicationCommands(clientId), { body: commands });
  logFn(`تم تسجيل ${data.length} أمر Slash عالمياً بنجاح (قد يستغرق دقائق للظهور).`);
  return data;
}

module.exports = { deployCommands };

// تشغيل مباشر من التيرمنال: node deploy-commands.js
if (require.main === module) {
  require("dotenv").config();
  deployCommands({
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.CLIENT_ID,
    guildId: process.env.MAIN_GUILD_ID
  }).catch((error) => {
    console.error("فشل تسجيل الأوامر:", error);
    process.exit(1);
  });
}
