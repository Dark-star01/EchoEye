const BRAND = {
  name: "EchoEye",
  icon: "https://cdn.discordapp.com/embed/avatars/0.png" // بدّلها بلوقو البوت الفعلي لاحقاً
};

const COLORS = {
  success: 0x2ecc71,
  error: 0xe74c3c,
  info: 0x3498db,
  warn: 0xf39c12
};

function buildEmbed({ type = "info", title, description, fields = [] }) {
  const emoji = { success: "✅", error: "❌", info: "ℹ️", warn: "⚠️" }[type] || "";
  return {
    author: { name: BRAND.name, icon_url: BRAND.icon },
    title: title ? `${emoji} ${title}`.trim() : undefined,
    description,
    color: COLORS[type] || COLORS.info,
    fields,
    footer: { text: "EchoEye", icon_url: BRAND.icon },
    timestamp: new Date().toISOString()
  };
}

module.exports = { buildEmbed, BRAND, COLORS };
