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
    allowedOrigins: (process.env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
    // Dev only: allow any http://localhost:<port> / 127.0.0.1:<port> (admin may start on 3001, 3002...)
    allowLocalhost:
      toBool(process.env.CORS_ALLOW_LOCALHOST) &&
      process.env.NODE_ENV !== "production",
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
    // Inbox for website enquiries; the sending mailbox itself when not set.
    contactTo: process.env.CONTACT_NOTIFY_EMAIL || process.env.EMAIL_USER,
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

  /**
   * Test / demo logins (QA, store review, seeded demo accounts). Disabled unless TEST_LOGIN_ENABLED=true.
   * Matching numbers get TEST_LOGIN_OTP instead of a random OTP and no SMS is sent.
   */
  testLogin: {
    enabled: toBool(process.env.TEST_LOGIN_ENABLED),
    otp: (process.env.TEST_LOGIN_OTP || "").trim(),
    mobiles: (process.env.TEST_LOGIN_MOBILES || "").split(",").map((s) => s.trim()).filter(Boolean),
    mobilePrefixes: (process.env.TEST_LOGIN_MOBILE_PREFIXES || "").split(",").map((s) => s.trim()).filter(Boolean),
  },

  auth: {
    // Returning the OTP in the send-otp response lets anyone log into any number. Dev only; never in production.
    exposeOtpInResponse:
      toBool(process.env.EXPOSE_OTP_IN_RESPONSE) && process.env.NODE_ENV !== "production",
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
      // Service account for FCM: base64 of the JSON (serverless, e.g. Vercel) or a file path (relative to backend/)
      serviceAccountBase64: process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || "",
      serviceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT || "",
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
      process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN || "",
    graphAccessToken: process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN || "",
    // "Instagram API with Instagram Login" (creator connects their own account via OAuth).
    // Meta Developer dashboard -> your app -> Instagram -> API setup with Instagram login.
    appId: process.env.INSTAGRAM_APP_ID || "",
    appSecret: process.env.INSTAGRAM_APP_SECRET || "",
    // Must exactly match a "Valid OAuth Redirect URI" in the Meta dashboard. Public HTTPS URL.
    oauthRedirectUri:
      process.env.INSTAGRAM_OAUTH_REDIRECT_URI ||
      (process.env.APP_BASE_URL
        ? `${process.env.APP_BASE_URL.replace(/\/$/, "")}/api/instagram/oauth/callback`
        : ""),
    oauthScopes: (
      process.env.INSTAGRAM_OAUTH_SCOPES ||
      "instagram_business_basic,instagram_business_manage_insights"
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    graphVersion: process.env.INSTAGRAM_GRAPH_VERSION || "v23.0",
    // Where the browser is sent after the OAuth callback (opens the app).
    appDeepLink: process.env.INSTAGRAM_APP_DEEP_LINK || "collab://instagram",
  },

  s3: {
    region: process.env.S3_REGION!,
    bucket: process.env.S3_BUCKET!,
    baseUrl: process.env.S3_BASE_URL!,
    enabled: toBool(process.env.S3_ENABLED),
    accessKeyId: process.env.S3_ACCESS_KEY_ID!,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
  },

  // File uploads: "firebase" (Firebase Storage), "s3" (S3/MinIO, needs S3_ENABLED=true) or "local".
  storage: {
    provider: (process.env.STORAGE_PROVIDER || "").toLowerCase(),
    firebase: {
      bucket: process.env.FIREBASE_STORAGE_BUCKET || "",
      // Path (relative to the backend folder) of a service-account JSON for the bucket's project
      serviceAccountPath: process.env.FIREBASE_STORAGE_SERVICE_ACCOUNT || "",
      // Same JSON as base64 (takes precedence; used on Vercel where the key file is not uploaded)
      serviceAccountBase64: process.env.FIREBASE_STORAGE_SERVICE_ACCOUNT_BASE64 || "",
    },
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
    sharedSecret: process.env.APPLE_IAP_SHARED_SECRET || "",
    bundleId: process.env.APPLE_BUNDLE_ID || "",
  },
};
