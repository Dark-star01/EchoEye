const fs = require("fs");
const path = require("path");
const { Client, Collection, GatewayIntentBits, Partials } = require("discord.js");
const config = require("./config");
const cache = require("./cache");
const db = require("./db");
const logger = require("./logger");
const { startHeartbeatServer } = require("./server");
const { deployCommands } = require("./deploy-commands");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildInvites
  ],
  partials: [Partials.Channel, Partials.Message, Partials.Reaction, Partials.User]
});

client.commands = new Collection(); // أوامر prefix (خاصة بالأونر)
client.slashCommands = new Collection(); // أوامر Slash
client.cacheStore = cache;
client.db = db;
client.config = config;
client.logger = logger;

function loadFiles(folder) {
  const target = path.join(__dirname, folder);
  if (!fs.existsSync(target)) return [];
  return fs.readdirSync(target).filter((file) => file.endsWith(".js"));
}

// تحميل أوامر prefix (allow/unallow فقط - أوامر الأونر)
for (const file of loadFiles("commands/prefix")) {
  const command = require(path.join(__dirname, "commands/prefix", file));
  if (!command?.name || typeof command.execute !== "function") continue;
  client.commands.set(command.name, command);
}

// تحميل أوامر Slash
for (const file of loadFiles("commands/slash")) {
  const command = require(path.join(__dirname, "commands/slash", file));
  if (!command?.data || typeof command.execute !== "function") continue;
  client.slashCommands.set(command.data.name, command);
}

for (const file of loadFiles("events")) {
  const event = require(path.join(__dirname, "events", file));
  if (!event?.name || typeof event.execute !== "function") continue;
  if (event.once) {
    client.once(event.name, (...args) => event.execute(client, ...args));
  } else {
    client.on(event.name, (...args) => event.execute(client, ...args));
  }
}

process.on("unhandledRejection", async (error) => {
  console.error(error);
  await logger.error("Unhandled Rejection", error?.message || String(error), {
    stack: error?.stack || "No stack"
  });
});

process.on("uncaughtException", async (error) => {
  console.error(error);
  await logger.error("Uncaught Exception", error?.message || String(error), {
    stack: error?.stack || "No stack"
  });
});

client.once("ready", async () => {
  try {
    await deployCommands({
      token: config.token,
      clientId: client.application.id,
      guildId: config.mainGuildId,
      logFn: (msg) => logger.info("Slash Commands Deployed", msg)
    });
  } catch (error) {
    await logger.error("Slash Commands Deploy Failed", error.message);
  }
});

startHeartbeatServer(client, process.env.PORT || 3000);

client.login(config.token);
