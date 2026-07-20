const config = require("./config");

const BRAND = {
  name: "EchoEye",
  icon: "https://cdn.discordapp.com/embed/avatars/0.png" // بدّلها بلوقو البوت الفعلي لاحقاً
};

const LEVELS = {
  INFO: { color: 0x2ecc71, emoji: "✅" },
  WARN: { color: 0xf39c12, emoji: "⚠️" },
  ERROR: { color: 0xe74c3c, emoji: "❌" },
  DEBUG: { color: 0x3498db, emoji: "🔍" }
};

async function sendWebhook(url, payload) {
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (_) {}
}

async function send(level, title, description, extra = {}) {
  const webhookUrl = level === "ERROR" && config.errorWebhookUrl ? config.errorWebhookUrl : config.logWebhookUrl;
  const meta = LEVELS[level] || LEVELS.INFO;

  const fields = Object.entries(extra).map(([name, value]) => ({
    name,
    value: String(value).slice(0, 1024) || "—",
    inline: String(value).length < 30
  }));

  const embed = {
    author: { name: BRAND.name, icon_url: BRAND.icon },
    title: `${meta.emoji} ${title || level}`,
    description: description || "",
    color: meta.color,
    fields,
    footer: { text: `EchoEye • ${level}`, icon_url: BRAND.icon },
    timestamp: new Date().toISOString()
  };

  await sendWebhook(webhookUrl, { embeds: [embed], username: BRAND.name, avatar_url: BRAND.icon });
}

module.exports = {
  info: (title, description, extra) => send("INFO", title, description, extra),
  warn: (title, description, extra) => send("WARN", title, description, extra),
  error: (title, description, extra) => send("ERROR", title, description, extra),
  debug: (title, description, extra) => send("DEBUG", title, description, extra)
};
