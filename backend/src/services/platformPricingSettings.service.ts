import { config } from "../config/config";
import { PlatformPricingSettings } from "../modals/platformPricingSettings.model";

export type FeeMode = "percentage" | "fixed";

export interface FeeRule {
  min: number;
  max: number;
  feeMode: FeeMode;
  feeValue: number;
  raw: string;
}

export interface FeeSectionSnapshot {
  feeMode: FeeMode;
  feeValue: number;
  feeRules: string[];
}

export interface GstSnapshot {
  percentage: number;
}

export interface ShoutoutPricingSnapshot extends FeeSectionSnapshot {
  voiceAmount: number;
  videoAmount: number;
  textAmount: number;
}

export interface SpinWheelSegmentSnapshot {
  label: string;
  coins: number;
  color: string;
}

export interface SpinSettingsSnapshot {
  dailySpinLimit: number;
  coinToMoneyRate: number;
  minimumCoinsToConvert: number;
  wheelSegments: SpinWheelSegmentSnapshot[];
}

export interface ProfileAccessSettingsSnapshot {
  videographerUnlockCoins: number;
}

export interface ShoutoutPriceOverrides {
  voiceMinPrice?: unknown;
  videoMinPrice?: unknown;
  textMinPrice?: unknown;
}

export interface PlatformPricingSnapshot {
  currency: string;
  gst: GstSnapshot;
  shoutout: ShoutoutPricingSnapshot;
  campaign: FeeSectionSnapshot;
  spin: SpinSettingsSnapshot;
  profileAccess: ProfileAccessSettingsSnapshot;
}

export interface GstBreakdown {
  baseAmount: number;
  gstPercentage: number;
  gstAmount: number;
  totalAmount: number;
}

export interface FeeBreakdown {
  baseAmount: number;
  feeMode: FeeMode;
  feeValue: number;
  platformFee: number;
  gstPercentage: number;
  gstAmount: number;
  totalAmount: number;
  sellerPayout: number;
  appliedRule?: string;
}

const DEFAULT_SETTINGS: PlatformPricingSnapshot = {
  currency: config.campaign.currency || "INR",
  gst: {
    percentage: Number(process.env.GST_PERCENTAGE || 18),
  },
  shoutout: {
    feeMode: (process.env.SHOUTOUT_PLATFORM_FEE_TYPE || "percentage") as FeeMode,
    feeValue: Number(process.env.SHOUTOUT_PLATFORM_FEE_VALUE || 10),
    feeRules: [],
    voiceAmount: Number(process.env.SHOUTOUT_VOICE_AMOUNT || 1500),
    videoAmount: Number(process.env.SHOUTOUT_VIDEO_AMOUNT || 1300),
    textAmount: Number(process.env.SHOUTOUT_TEXT_AMOUNT || 1300),
  },
  campaign: {
    feeMode: (process.env.CAMPAIGN_ADMIN_COMMISSION_TYPE || "percentage") as FeeMode,
    feeValue: Number(process.env.CAMPAIGN_ADMIN_COMMISSION_VALUE || 10),
    feeRules: [],
  },
  spin: {
    dailySpinLimit: Number(process.env.SPIN_DAILY_LIMIT || 1),
    coinToMoneyRate: Number(process.env.COIN_TO_MONEY_RATE || config.rewards.coinToMoneyRate || 0.1),
    minimumCoinsToConvert: Number(
      process.env.MINIMUM_COINS_TO_CONVERT || config.rewards.minimumCoinsToConvert || 100,
    ),
    wheelSegments: [
      { label: "10", coins: 10, color: "#F6C945" },
      { label: "0", coins: 0, color: "#0EA5E9" },
      { label: "25", coins: 25, color: "#34D399" },
      { label: "5", coins: 5, color: "#F97316" },
      { label: "50", coins: 50, color: "#A855F7" },
      { label: "0", coins: 0, color: "#EF4444" },
      { label: "100", coins: 100, color: "#22C55E" },
      { label: "15", coins: 15, color: "#F59E0B" },
    ],
  },
  profileAccess: {
    videographerUnlockCoins: Number(process.env.VIDEOGRAPHER_PROFILE_UNLOCK_COINS || 50),
  },
};

let cachedSettings: PlatformPricingSnapshot = cloneSettings(DEFAULT_SETTINGS);

function cloneSettings(settings: PlatformPricingSnapshot): PlatformPricingSnapshot {
  return {
    currency: settings.currency,
    gst: {
      percentage: settings.gst.percentage,
    },
    shoutout: {
      feeMode: settings.shoutout.feeMode,
      feeValue: settings.shoutout.feeValue,
      feeRules: [...settings.shoutout.feeRules],
      voiceAmount: settings.shoutout.voiceAmount,
      videoAmount: settings.shoutout.videoAmount,
      textAmount: settings.shoutout.textAmount,
    },
    campaign: {
      feeMode: settings.campaign.feeMode,
      feeValue: settings.campaign.feeValue,
      feeRules: [...settings.campaign.feeRules],
    },
    spin: {
      dailySpinLimit: settings.spin.dailySpinLimit,
      coinToMoneyRate: settings.spin.coinToMoneyRate,
      minimumCoinsToConvert: settings.spin.minimumCoinsToConvert,
      wheelSegments: settings.spin.wheelSegments.map((segment) => ({ ...segment })),
    },
    profileAccess: {
      videographerUnlockCoins: settings.profileAccess.videographerUnlockCoins,
    },
  };
}

function normalizeMode(value: unknown, fallback: FeeMode): FeeMode {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "fixed" || normalized === "percentage") return normalized;
  return fallback;
}

function toFiniteNumber(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toOptionalPositiveNumber(value: unknown): number | null {
  const parsed = toFiniteNumber(value, NaN);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function normalizeRuleList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item ?? "").trim())
      .filter((item) => item.length > 0);
  }

  if (typeof value === "string") {
    return value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  return [];
}

function normalizeSpinSegment(
  value: unknown,
  fallback: SpinWheelSegmentSnapshot,
): SpinWheelSegmentSnapshot {
  if (!value || typeof value !== "object") {
    return { ...fallback };
  }

  const raw = value as Record<string, unknown>;
  const label = String(raw.label ?? fallback.label ?? "0").trim() || fallback.label;
  const coins = Math.max(0, toFiniteNumber(raw.coins, fallback.coins));
  const color = String(raw.color ?? fallback.color ?? "#0EA5E9").trim() || fallback.color;

  return { label, coins, color };
}

function normalizeSpinSegments(value: unknown): SpinWheelSegmentSnapshot[] {
  const defaults = DEFAULT_SETTINGS.spin.wheelSegments;

  if (Array.isArray(value) && value.length > 0) {
    const segments = value
      .slice(0, 8)
      .map((segment, index) =>
        normalizeSpinSegment(segment, defaults[index % defaults.length]),
      );

    while (segments.length < 8) {
      const fallback = defaults[segments.length % defaults.length];
      segments.push({ ...fallback });
    }

    return segments;
  }

  return defaults.map((segment) => ({ ...segment }));
}

function normalizeSettings(
  raw: Partial<PlatformPricingSnapshot> & Record<string, any>,
): PlatformPricingSnapshot {
  const gst = (raw.gst ?? {}) as Partial<GstSnapshot>;
  const shoutout = (raw.shoutout ?? {}) as Partial<ShoutoutPricingSnapshot>;
  const campaign = (raw.campaign ?? {}) as Partial<FeeSectionSnapshot>;
  const spin = (raw.spin ?? {}) as Partial<SpinSettingsSnapshot>;
  const profileAccess = (raw.profileAccess ?? {}) as Partial<ProfileAccessSettingsSnapshot>;

  return {
    currency: String(raw.currency || DEFAULT_SETTINGS.currency || "INR").trim() || "INR",
    gst: {
      percentage: Math.min(
        100,
        Math.max(0, toFiniteNumber(gst.percentage, DEFAULT_SETTINGS.gst.percentage)),
      ),
    },
    shoutout: {
      feeMode: normalizeMode(shoutout.feeMode, DEFAULT_SETTINGS.shoutout.feeMode),
      feeValue: toFiniteNumber(shoutout.feeValue, DEFAULT_SETTINGS.shoutout.feeValue),
      feeRules: normalizeRuleList(shoutout.feeRules),
      voiceAmount: Math.max(
        0,
        toFiniteNumber(shoutout.voiceAmount, DEFAULT_SETTINGS.shoutout.voiceAmount),
      ),
      videoAmount: Math.max(
        0,
        toFiniteNumber(shoutout.videoAmount, DEFAULT_SETTINGS.shoutout.videoAmount),
      ),
      textAmount: Math.max(
        0,
        toFiniteNumber(shoutout.textAmount, DEFAULT_SETTINGS.shoutout.textAmount),
      ),
    },
    campaign: {
      feeMode: normalizeMode(campaign.feeMode, DEFAULT_SETTINGS.campaign.feeMode),
      feeValue: toFiniteNumber(campaign.feeValue, DEFAULT_SETTINGS.campaign.feeValue),
      feeRules: normalizeRuleList(campaign.feeRules),
    },
    spin: {
      dailySpinLimit: Math.max(
        1,
        Math.round(toFiniteNumber(spin.dailySpinLimit, DEFAULT_SETTINGS.spin.dailySpinLimit)),
      ),
      coinToMoneyRate: Math.max(
        0,
        toFiniteNumber(spin.coinToMoneyRate, DEFAULT_SETTINGS.spin.coinToMoneyRate),
      ),
      minimumCoinsToConvert: Math.max(
        1,
        Math.round(
          toFiniteNumber(
            spin.minimumCoinsToConvert,
            DEFAULT_SETTINGS.spin.minimumCoinsToConvert,
          ),
        ),
      ),
      wheelSegments: normalizeSpinSegments(spin.wheelSegments),
    },
    profileAccess: {
      videographerUnlockCoins: Math.max(
        0,
        Math.round(
          toFiniteNumber(
            profileAccess.videographerUnlockCoins,
            DEFAULT_SETTINGS.profileAccess.videographerUnlockCoins,
          ),
        ),
      ),
    },
  };
}

function parseFeeRule(raw: string): FeeRule | null {
  const rule = raw.trim();
  if (!rule) return null;

  const pipeMatch = rule.match(
    /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*[|:]\s*(percentage|fixed)\s*[|:]\s*(\d+(?:\.\d+)?)$/i,
  );
  if (pipeMatch) {
    return {
      min: Number(pipeMatch[1]),
      max: Number(pipeMatch[2]),
      feeMode: pipeMatch[3].toLowerCase() as FeeMode,
      feeValue: Number(pipeMatch[4]),
      raw,
    };
  }

  const percentageMatch = rule.match(
    /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*=\s*(\d+(?:\.\d+)?)\s*%$/,
  );
  if (percentageMatch) {
    return {
      min: Number(percentageMatch[1]),
      max: Number(percentageMatch[2]),
      feeMode: "percentage",
      feeValue: Number(percentageMatch[3]),
      raw,
    };
  }

  const fixedMatch = rule.match(
    /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*=\s*₹?\s*(\d+(?:\.\d+)?)$/i,
  );
  if (fixedMatch) {
    return {
      min: Number(fixedMatch[1]),
      max: Number(fixedMatch[2]),
      feeMode: "fixed",
      feeValue: Number(fixedMatch[3]),
      raw,
    };
  }

  return null;
}

function pickRule(
  amount: number,
  rules: string[],
): FeeRule | null {
  for (const rawRule of rules) {
    const parsed = parseFeeRule(rawRule);
    if (!parsed) continue;
    if (amount >= parsed.min && amount <= parsed.max) return parsed;
  }
  return null;
}

function calculateFeeAmount(
  amount: number,
  section: FeeSectionSnapshot,
  options?: { allowExceedAmount?: boolean },
): FeeBreakdown {
  const baseAmount = Math.max(0, Number(amount) || 0);
  const matchedRule = pickRule(baseAmount, section.feeRules);
  const feeMode = matchedRule?.feeMode ?? section.feeMode;
  const feeValue = matchedRule?.feeValue ?? section.feeValue;
  const rawFee =
    feeMode === "percentage" ? (baseAmount * feeValue) / 100 : feeValue;
  const platformFee = options?.allowExceedAmount
    ? rawFee
    : Math.min(rawFee, baseAmount);
  const subtotalAmount = baseAmount + platformFee;
  const gstBreakdown = calculateGstAmount(subtotalAmount);
  const sellerPayout = Math.max(0, baseAmount - platformFee);

  return {
    baseAmount,
    feeMode,
    feeValue,
    platformFee: Math.round(platformFee * 100) / 100,
    gstPercentage: gstBreakdown.gstPercentage,
    gstAmount: gstBreakdown.gstAmount,
    totalAmount: gstBreakdown.totalAmount,
    sellerPayout: Math.round(sellerPayout * 100) / 100,
    appliedRule: matchedRule?.raw,
  };
}

function calculateGstAmount(amount: number): GstBreakdown {
  const baseAmount = Math.max(0, Number(amount) || 0);
  const gstPercentage = Math.max(0, cachedSettings.gst.percentage || 0);
  const gstAmount = Number(((baseAmount * gstPercentage) / 100).toFixed(2));
  const totalAmount = Number((baseAmount + gstAmount).toFixed(2));

  return {
    baseAmount,
    gstPercentage,
    gstAmount,
    totalAmount,
  };
}

export class PlatformPricingSettingsService {
  static getSnapshot(): PlatformPricingSnapshot {
    return cloneSettings(cachedSettings);
  }

  static async loadSettings() {
    const pricingModel = PlatformPricingSettings as any;
    const doc = await pricingModel.findOne({ key: "global" }).lean();
    if (!doc) {
      const created = await pricingModel.create({
        key: "global",
        ...DEFAULT_SETTINGS,
      });
      const normalized = normalizeSettings(created.toObject());
      cachedSettings = normalized;
      return cloneSettings(normalized);
    }

    const normalized = normalizeSettings(doc as any);
    cachedSettings = normalized;
    return cloneSettings(normalized);
  }

  static async upsertSettings(
    payload: Partial<PlatformPricingSnapshot> & Record<string, any>,
    updatedBy?: string,
  ) {
    const current = cloneSettings(cachedSettings);
    const normalizedInput = normalizeSettings({
      ...current,
      ...payload,
      gst: {
        ...current.gst,
        ...(payload.gst ?? {}),
      },
      shoutout: {
        ...current.shoutout,
        ...(payload.shoutout ?? {}),
      },
      campaign: {
        ...current.campaign,
        ...(payload.campaign ?? {}),
      },
    });

    if (normalizedInput.shoutout.feeMode === "percentage") {
      normalizedInput.shoutout.feeValue = Math.min(
        100,
        Math.max(0, normalizedInput.shoutout.feeValue),
      );
    }

    if (normalizedInput.campaign.feeMode === "percentage") {
      normalizedInput.campaign.feeValue = Math.min(
        100,
        Math.max(0, normalizedInput.campaign.feeValue),
      );
    }

    if (normalizedInput.spin.coinToMoneyRate <= 0) {
      normalizedInput.spin.coinToMoneyRate = DEFAULT_SETTINGS.spin.coinToMoneyRate;
    }

    if (normalizedInput.spin.wheelSegments.length !== 8) {
      normalizedInput.spin.wheelSegments = normalizeSpinSegments(
        normalizedInput.spin.wheelSegments,
      );
    }

    normalizedInput.profileAccess = {
      videographerUnlockCoins: Math.max(
        0,
        Math.round(
          toFiniteNumber(
            normalizedInput.profileAccess?.videographerUnlockCoins,
            DEFAULT_SETTINGS.profileAccess.videographerUnlockCoins,
          ),
        ),
      ),
    };

    normalizedInput.gst = {
      percentage: Math.min(
        100,
        Math.max(0, toFiniteNumber(normalizedInput.gst.percentage, DEFAULT_SETTINGS.gst.percentage)),
      ),
    };

    const pricingModel = PlatformPricingSettings as any;
    
    // Fetch current document to get existing subscription/notificationPage
    const existingDoc = await pricingModel.findOne({ key: "global" }).lean() as any;
    
    // Build the $set object with proper field handling
    const $set: any = {
      key: "global",
      currency: normalizedInput.currency,
      gst: normalizedInput.gst,
      shoutout: normalizedInput.shoutout,
      campaign: normalizedInput.campaign,
      spin: normalizedInput.spin,
      profileAccess: normalizedInput.profileAccess,
      // Always include subscription and notificationPage - use payload or existing or defaults
      subscription: "subscription" in payload ? payload.subscription : (existingDoc?.subscription ?? { enabled: true }),
      notificationPage: "notificationPage" in payload ? payload.notificationPage : (existingDoc?.notificationPage ?? { enabled: true }),
      ...(updatedBy ? { updatedBy } : {}),
    };

    const updatedDoc = await pricingModel.findOneAndUpdate(
      { key: "global" },
      { $set },
      { new: true, upsert: true },
    );

    cachedSettings = normalizeSettings(updatedDoc?.toObject() || normalizedInput);
    config.rewards.coinToMoneyRate = cachedSettings.spin.coinToMoneyRate;
    config.rewards.minimumCoinsToConvert = cachedSettings.spin.minimumCoinsToConvert;
    return updatedDoc?.toObject() || cloneSettings(cachedSettings);
  }

  static resolveShoutoutBaseAmount(
    shoutoutType: string | undefined,
    fallbackAmount: number,
    overrides?: ShoutoutPriceOverrides,
  ): number {
    const snapshot = this.getSnapshot();
    const type = String(shoutoutType || "").trim().toLowerCase();
    const voiceOverride = toOptionalPositiveNumber(overrides?.voiceMinPrice);
    const videoOverride = toOptionalPositiveNumber(overrides?.videoMinPrice);
    const textOverride = toOptionalPositiveNumber(overrides?.textMinPrice);

    if (type === "voice_recording" || type === "voice" || type === "audio") {
      return voiceOverride ?? snapshot.shoutout.voiceAmount ?? fallbackAmount;
    }

    if (type === "video") {
      return videoOverride ?? snapshot.shoutout.videoAmount ?? fallbackAmount;
    }

    if (type === "message" || type === "text") {
      return textOverride ?? snapshot.shoutout.textAmount ?? fallbackAmount;
    }

    return fallbackAmount > 0 ? fallbackAmount : snapshot.shoutout.textAmount;
  }

  static calculateShoutoutBreakdown(amount: number): FeeBreakdown {
    const snapshot = this.getSnapshot();
    return calculateFeeAmount(amount, snapshot.shoutout, {
      allowExceedAmount: false,
    });
  }

  static calculateCampaignCommission(amount: number): FeeBreakdown {
    const snapshot = this.getSnapshot();
    return calculateFeeAmount(amount, snapshot.campaign, {
      allowExceedAmount: true,
    });
  }

  static calculateGstBreakdown(amount: number): GstBreakdown {
    return calculateGstAmount(amount);
  }
}
