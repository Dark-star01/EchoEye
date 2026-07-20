require("dotenv").config();

const config = {
  token: process.env.DISCORD_TOKEN,
  ownerId: process.env.OWNER_ID,
  mainGuildId: process.env.MAIN_GUILD_ID,
  prefix: process.env.PREFIX || "!",
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  logWebhookUrl: process.env.LOG_WEBHOOK_URL || "",
  errorWebhookUrl: process.env.ERROR_WEBHOOK_URL || "",
  defaultMinAccountAgeDays: Number(process.env.DEFAULT_MIN_ACCOUNT_AGE_DAYS || 30),
  defaultWarningThreshold: Number(process.env.DEFAULT_WARNING_THRESHOLD || 2),
  defaultDmMessage:
    process.env.DEFAULT_DM_MESSAGE ||
    "تم رفض تصويتك.\n\nالسبب:\nعمر حسابك أقل من الحد الأدنى المسموح.\n\nإذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع إدارة السيرفر."
};

module.exports = config;
