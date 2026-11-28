import path from "path";
import dotenv from "dotenv";

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const toBool = (value: string | undefined): boolean => value === "true";

export const config = {
  env: process.env.NODE_ENV || "production",
  port: Number(process.env.PORT) || 8080,
  baseUrl: process.env.APP_BASE_URL!,
  frontendUrl: process.env.FRONTEND_URL!,

  dpo: {
    companyToken: process.env.DPO_COMPANY_TOKEN,
    apiUrl: process.env.DPO_API_URL || "https://secure.3gdirectpay.com/API/v6/",
    paymentBaseUrl:
      process.env.DPO_PAYMENT_BASE_URL ||
      "https://secure.3gdirectpay.com/payv2.php",
    timeoutMs: 10000,
    defaultCurrency: "USD",
  },

  pesapal: {
    publicKey: process.env.PESAPAL_PUBLIC_KEY,
    consumerKey: process.env.PESAPAL_CONSUMER_KEY,
    consumerSecret: process.env.PESAPAL_CONSUMER_SECRET,
    apiUrl: `${process.env.PESAPAL_TEST_URL}`,
    paymentUrl: `${process.env.PESAPAL_TEST_URL}`,
  },

  cors: {
    enabled: toBool(process.env.CORS_ENABLED),
    allowedOrigins: process.env.ALLOWED_ORIGINS?.split(",") || [],
  },

  db: {
    url: process.env.DB_URL!,
    name: process.env.DB_NAME!,
  },

  jwt: {
    maxAge: Number(process.env.MAX_AGE!) || 7,
    secret: process.env.JWT_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    refreshSecret: process.env.REFRESH_TOKEN_SECRET!,
    refreshExpiresIn: process.env.REFRESH_EXPIRES_IN || "7d",
  },

  email: {
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    user: process.env.EMAIL_USER,
    from: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
    secure: toBool(process.env.EMAIL_SECURE),
    enabled: toBool(process.env.EMAIL_ENABLED),
  },

  initAdmin: {
    enabled: toBool(process.env.INIT_ADMIN),
    name: process.env.ADMIN_NAME!,
    email: process.env.ADMIN_EMAIL!,
    password: process.env.ADMIN_PASSWORD!,
  },

  sms: {
    enabled: toBool(process.env.SMS_ENABLED),
    provider: process.env.SMS_PROVIDER || "smsgatewayhub",
    apiKey: process.env.SMS_API_KEY,
    senderId: process.env.SMS_SENDER_ID,
    route: process.env.SMS_ROUTE || "1",
    channel: process.env.SMS_CHANNEL || "2",
    dcs: process.env.SMS_DCS || "0",
    flashsms: process.env.SMS_FLASHSMS || "0",
    entityId: process.env.SMS_ENTITY_ID,
    templateId: process.env.SMS_TEMPLATE_ID,
    twilio: {
      sid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
      phoneNumber: process.env.TWILIO_PHONE_NUMBER,
    },
  },

  notification: {
    enabled: toBool(process.env.NOTIFICATION_ENABLED),
    provider: process.env.NOTIFICATION_PROVIDER!,
    firebase: {
      serverKey: process.env.FIREBASE_SERVER_KEY!,
      projectId: process.env.FIREBASE_PROJECT_ID!,
    },
  },

  payment: {
    enabled: toBool(process.env.PAYMENT_ENABLED),
    gateway: process.env.PAYMENT_GATEWAY!,
    razorpay: {
      keyId: process.env.RAZORPAY_KEY_ID!,
      keySecret: process.env.RAZORPAY_KEY_SECRET!,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET!,
    },
  },

  instagram: {
    webhookVerifyToken:
      process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN || "collabskool_verify_token",
    graphAccessToken: process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN || "",
  },

  s3: {
    region: process.env.S3_REGION!,
    bucket: process.env.S3_BUCKET!,
    baseUrl: process.env.S3_BASE_URL!,
    enabled: toBool(process.env.S3_ENABLED),
    accessKeyId: process.env.S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
  },

  cron: {
    timezone: process.env.APP_TIMEZONE || "Asia/Kolkata",
    beatPlanReminderCron: process.env.BEAT_PLAN_CRON || "*/15 * * * *",
  },

  security: {
    ips: process.env.BLOCKED_IPS?.split(",") || [],
    rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 100),
    rateLimitEnabled: toBool(process.env.RATE_LIMIT_ENABLED),
    rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
  },

  rewards: {
    // Coin to money exchange rate
    // 1 coin = COIN_TO_MONEY_RATE (in rupees)
    // Default: 100 coins = 10 rupees (1 coin = 0.1 rupees)
    coinToMoneyRate: Number(process.env.COIN_TO_MONEY_RATE || 0.1),
    // Minimum coins to convert (e.g., 100 coins minimum)
    minimumCoinsToConvert: Number(process.env.MINIMUM_COINS_TO_CONVERT || 100),
    // Currency for wallet
    currency: process.env.REWARD_CURRENCY || "INR",
  },

  campaign: {
    // Admin platform commission type: "percentage" or "fixed"
    adminCommissionType: (process.env.CAMPAIGN_ADMIN_COMMISSION_TYPE || "percentage") as "percentage" | "fixed",
    // Admin platform commission value
    // If type is "percentage": 10 means 10% (0-100)
    // If type is "fixed": 1000 means ₹1000 fixed amount
    adminCommissionValue: Number(process.env.CAMPAIGN_ADMIN_COMMISSION_VALUE || 10),
    // Currency for campaigns
    currency: process.env.CAMPAIGN_CURRENCY || "INR",
  },

  appleIap: {
    sharedSecret: process.env.APPLE_IAP_SHARED_SECRET || "de33b0d2becf466c861daedf916ebac7",
    bundleId: process.env.APPLE_BUNDLE_ID || "com.collabskool",
  },
};
