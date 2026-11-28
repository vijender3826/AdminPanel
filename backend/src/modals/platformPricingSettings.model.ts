import mongoose, { Schema, Document, model } from "mongoose";

export type FeeMode = "percentage" | "fixed";

export interface IFeeSection {
  feeMode: FeeMode;
  feeValue: number;
  feeRules: string[];
}

export interface IGstSection {
  percentage: number;
}

export interface ISpinWheelSegment {
  label: string;
  coins: number;
  color: string;
}

export interface ISpinSettings {
  dailySpinLimit: number;
  coinToMoneyRate: number;
  minimumCoinsToConvert: number;
  wheelSegments: ISpinWheelSegment[];
}

export interface IShoutoutPricingSection extends IFeeSection {
  voiceAmount: number;
  videoAmount: number;
  textAmount: number;
}

export interface ISubscriptionSettings {
  enabled: boolean;
}

export interface INotificationPageSettings {
  enabled: boolean;
}

export interface IProfileAccessSettings {
  videographerUnlockCoins: number;
}

export interface IPlatformPricingSettings extends Document {
  key: string;
  currency: string;
  gst: IGstSection;
  shoutout: IShoutoutPricingSection;
  campaign: IFeeSection;
  spin: ISpinSettings;
  profileAccess: IProfileAccessSettings;
  subscription: ISubscriptionSettings;
  notificationPage?: INotificationPageSettings;
  updatedBy?: mongoose.Types.ObjectId;
}

const DEFAULT_SPIN_SEGMENTS: ISpinWheelSegment[] = [
  { label: "10", coins: 10, color: "#F6C945" },
  { label: "0", coins: 0, color: "#0EA5E9" },
  { label: "25", coins: 25, color: "#34D399" },
  { label: "5", coins: 5, color: "#F97316" },
  { label: "50", coins: 50, color: "#A855F7" },
  { label: "0", coins: 0, color: "#EF4444" },
  { label: "100", coins: 100, color: "#22C55E" },
  { label: "15", coins: 15, color: "#F59E0B" },
];

const FeeSectionSchema = new Schema<IFeeSection>(
  {
    feeMode: {
      type: String,
      enum: ["percentage", "fixed"],
      default: "percentage",
    },
    feeValue: { type: Number, default: 10, min: 0 },
    feeRules: { type: [String], default: [] },
  },
  { _id: false }
);

const SpinWheelSegmentSchema = new Schema<ISpinWheelSegment>(
  {
    label: { type: String, default: "0" },
    coins: { type: Number, default: 0, min: 0 },
    color: { type: String, default: "#0EA5E9" },
  },
  { _id: false }
);

const ShoutoutPricingSchema = new Schema<IShoutoutPricingSection>(
  {
    feeMode: {
      type: String,
      enum: ["percentage", "fixed"],
      default: "percentage",
    },
    feeValue: { type: Number, default: 10, min: 0 },
    feeRules: { type: [String], default: [] },
    voiceAmount: { type: Number, default: 1500, min: 0 },
    videoAmount: { type: Number, default: 1300, min: 0 },
    textAmount: { type: Number, default: 1300, min: 0 },
  },
  { _id: false }
);

const GstSectionSchema = new Schema<IGstSection>(
  {
    percentage: { type: Number, default: 18, min: 0, max: 100 },
  },
  { _id: false }
);

const SpinSettingsSchema = new Schema<ISpinSettings>(
  {
    dailySpinLimit: { type: Number, default: 1, min: 1 },
    coinToMoneyRate: { type: Number, default: 0.1, min: 0 },
    minimumCoinsToConvert: { type: Number, default: 100, min: 1 },
    wheelSegments: {
      type: [SpinWheelSegmentSchema],
      default: () => DEFAULT_SPIN_SEGMENTS,
    },
  },
  { _id: false }
);

const SubscriptionSettingsSchema = new Schema<ISubscriptionSettings>(
  {
    enabled: { type: Boolean },
  },
  { _id: false }
);

const NotificationPageSettingsSchema = new Schema<INotificationPageSettings>(
  {
    enabled: { type: Boolean },
  },
  { _id: false }
);

const ProfileAccessSettingsSchema = new Schema<IProfileAccessSettings>(
  {
    videographerUnlockCoins: { type: Number, default: 50, min: 0 },
  },
  { _id: false }
);

const PlatformPricingSettingsSchema = new Schema<IPlatformPricingSettings>(
  {
    key: { type: String, default: "global", unique: true, index: true },
    currency: { type: String, default: "INR" },
    gst: { type: GstSectionSchema, default: () => ({}) },
    shoutout: { type: ShoutoutPricingSchema, default: () => ({}) },
    campaign: { type: FeeSectionSchema, default: () => ({}) },
    spin: { type: SpinSettingsSchema, default: () => ({}) },
    profileAccess: { type: ProfileAccessSettingsSchema, default: () => ({}) },
    subscription: { type: SubscriptionSettingsSchema },
    notificationPage: { type: NotificationPageSettingsSchema },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  { timestamps: true }
);

export const PlatformPricingSettings =
  mongoose.models.PlatformPricingSettings ||
  model<IPlatformPricingSettings>(
    "PlatformPricingSettings",
    PlatformPricingSettingsSchema
  );
