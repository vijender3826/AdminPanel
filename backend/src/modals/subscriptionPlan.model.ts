import mongoose, { Schema, Document, model } from "mongoose";

/**
 * Subscription Plan - Admin-managed plans for acceptors (influencers/videographers)
 * Controls what creators can do and application limits
 */

export enum PlanStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  ARCHIVED = "archived",
}

export enum PlanTier {
  BASIC = "basic",
  STANDARD = "standard",
  PREMIUM = "premium",
  ENTERPRISE = "enterprise",
}

export enum LimitType {
  UNLIMITED = "unlimited",
  MANUAL = "manual",
}

export interface IFeature {
  name: string;
  description?: string;
  enabled: boolean;
  limit?: number;
}

export interface ISubscriptionPlan extends Document {
  // Basic Info
  name: string;
  description?: string;
  tier: PlanTier;
  
  // Pricing
  price: number;
  currency: string;
  billingCycle: "monthly" | "quarterly" | "yearly";
  durationDays: number;
  
  // Features & Permissions
  features: IFeature[];
  
  // Application Limits - NEW REQUIRED FIELDS
  limitType: LimitType;
  applicationLimit?: number;
  
  // Permissions - OPTIONAL
  canApplyToCampaigns: boolean;
  canEditProfile: boolean;
  canSetCustomRates: boolean;
  canAccessAnalytics: boolean;
  premiumSupport: boolean;
  
  // Mobile / Apple IAP
  appleProductId?: string;

  // Status & Visibility
  status: PlanStatus;
  isVisible: boolean;
  /** Website pricing page only. Plans saved before this field existed count as shown. */
  showOnWebsite: boolean;
  isDefault: boolean;
  
  // Admin Info
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionPlanSchema = new Schema<ISubscriptionPlan>(
  {
    name: {
      type: String,
      required: true,
      index: true,
    },
    description: String,
    tier: {
      type: String,
      enum: Object.values(PlanTier),
      default: PlanTier.BASIC,
      required: true,
    },
    
    // Pricing
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "INR",
    },
    billingCycle: {
      type: String,
      enum: ["monthly", "quarterly", "yearly"],
      default: "monthly",
      required: true,
    },
    
    // Duration
    durationDays: {
      type: Number,
      required: true,
      min: 1,
    },
    
    // Features
    features: [
      {
        name: { type: String, required: true },
        description: String,
        enabled: { type: Boolean, default: true },
        limit: Number,
        _id: false,
      },
    ],
    
    // Application Limits - NEW REQUIRED FIELDS
    limitType: {
      type: String,
      enum: Object.values(LimitType),
      default: LimitType.UNLIMITED,
      required: true,
    },
    applicationLimit: {
      type: Number,
      min: 1,
      validate: {
        validator: function (this: ISubscriptionPlan) {
          if (this.limitType === LimitType.MANUAL && !this.applicationLimit) {
            return false;
          }
          return true;
        },
        message: "applicationLimit is required when limitType is 'manual'",
      },
    },
    
    // Permissions - OPTIONAL
    canApplyToCampaigns: { type: Boolean, default: true },
    canEditProfile: { type: Boolean, default: true },
    canSetCustomRates: { type: Boolean, default: false },
    canAccessAnalytics: { type: Boolean, default: false },
    premiumSupport: { type: Boolean, default: false },

    // Mobile / Apple IAP
    appleProductId: {
      type: String,
      index: true,
      sparse: true,
    },
    
    // Status
    status: {
      type: String,
      enum: Object.values(PlanStatus),
      default: PlanStatus.ACTIVE,
      index: true,
    },
    isVisible: {
      type: Boolean,
      default: true,
      index: true,
    },
    showOnWebsite: { type: Boolean, default: true },
    isDefault: {
      type: Boolean,
      default: false,
    },
    
    // Admin Info
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

// Indexes for common queries
SubscriptionPlanSchema.index({ status: 1, isVisible: 1 });
SubscriptionPlanSchema.index({ tier: 1 });
SubscriptionPlanSchema.index({ price: 1 });
SubscriptionPlanSchema.index({ limitType: 1 });

export const SubscriptionPlan =
  mongoose.models.SubscriptionPlan ||
  model<ISubscriptionPlan>("SubscriptionPlan", SubscriptionPlanSchema);
