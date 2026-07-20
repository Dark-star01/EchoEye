// سكربت تسجيل أوامر Slash عند ديسكورد
// يستخدم مرة واحدة بعد أي تعديل على الأوامر: node deploy-commands.js
const fs = require("fs");
const path = require("path");
const { REST, Routes } = require("discord.js");
require("dotenv").config();

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.MAIN_GUILD_ID; // تسجيل على سيرفر واحد = فوري (مفيد للتطوير)

if (!token || !clientId) {
  console.error("لازم تحط DISCORD_TOKEN و CLIENT_ID في ملف .env");
  process.exit(1);
}

const commandsPath = path.join(__dirname, "commands", "slash");
const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith(".js"));

const commands = [];
for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (command?.data) commands.push(command.data.toJSON());
}

const rest = new REST().setToken(token);

(async () => {
  try {
    console.log(`جاري تسجيل ${commands.length} أمر Slash...`);

    let data;
    if (guildId) {
      // تسجيل على سيرفر واحد فقط -> يظهر فوراً (أفضل للتطوير والتجربة)
      data = await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
      console.log(`تم تسجيل ${data.length} أمر على السيرفر ${guildId} بنجاح.`);
    } else {
      // تسجيل عالمي -> يأخذ لحد ساعة عشان يظهر بكل السيرفرات
      data = await rest.put(Routes.applicationCommands(clientId), { body: commands });
      console.log(`تم تسجيل ${data.length} أمر عالمياً بنجاح (قد يستغرق دقائق للظهور).`);
    }
  } catch (error) {
    console.error("فشل تسجيل الأوامر:", error);
  }
})();
