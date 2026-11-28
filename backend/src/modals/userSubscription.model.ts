import mongoose, { Schema, Document, model } from "mongoose";

/**
 * User Subscription - Tracks which users (influencers/videographers) are subscribed to which plans
 * This is the membership record that determines if a user can apply to campaigns
 */

export enum SubscriptionStatus {
  ACTIVE = "active",
  EXPIRED = "expired",
  CANCELLED = "cancelled",
  SUSPENDED = "suspended",
  PENDING_RENEWAL = "pending_renewal",
}

export interface IUserSubscription extends Document {
  // User & Plan References
  userId: mongoose.Types.ObjectId; // The user (influencer/videographer)
  planId: mongoose.Types.ObjectId; // The plan they subscribed to
  
  // Subscription Dates
  startDate: Date; // When the subscription started
  endDate: Date; // When the subscription ends
  renewalDate?: Date; // Next renewal date (if auto-renewal is enabled)
  
  // Status & Status History
  status: SubscriptionStatus; // Current status: active, expired, cancelled, suspended
  isActive: boolean; // Computed: endDate > now && status === ACTIVE
  cancelledAt?: Date; // When it was cancelled (if applicable)
  cancelledBy?: mongoose.Types.ObjectId; // Who cancelled it (admin ID)
  cancellationReason?: string; // Why it was cancelled
  
  // Payment Info
  paymentMethod?: string; // e.g., "credit_card", "wallet", "bank_transfer", "apple_iap"
  paymentGateway?: string; // e.g., "razorpay", "apple_iap"
  paymentId?: string; // Reference to payment in payment system
  orderId?: string; // Razorpay order ID
  transactionId?: string; // Transaction ID from payment gateway
  appleOriginalTransactionId?: string; // Apple IAP original transaction ID
  appleProductId?: string; // Apple IAP product ID
  amountPaid: number; // Amount paid for this subscription
  currency: string; // Currency used (default: INR)
  
  // Renewal Settings
  autoRenew: boolean; // Automatically renew subscription when it expires
  renewalFailureAttempts?: number; // Number of times renewal has failed
  lastRenewalAttempt?: Date; // Last time auto-renewal was attempted
  
  // Usage Tracking (for monitoring)
  applicationsThisMonth: number; // How many campaigns they've applied to this month
  lastApplicationDate?: Date; // Last time they applied to a campaign
  activeApplications: number; // Current active campaign applications
  
  // Metadata
  notes?: string; // Admin notes
  tags?: string[]; // For filtering/categorization
  source?: string; // How they got the subscription (e.g., "direct_purchase", "referral", "admin_grant")
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const UserSubscriptionSchema = new Schema<IUserSubscription>(
  {
    // User & Plan References
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    planId: {
      type: Schema.Types.ObjectId,
      ref: "SubscriptionPlan",
      required: true,
      index: true,
    },
    
    // Subscription Dates
    startDate: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    endDate: {
      type: Date,
      required: true,
    },
    renewalDate: Date,
    
    // Status
    status: {
      type: String,
      enum: Object.values(SubscriptionStatus),
      default: SubscriptionStatus.ACTIVE,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    cancelledAt: Date,
    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    cancellationReason: String,
    
    // Payment Info
    paymentMethod: String,
    paymentGateway: String,
    paymentId: String,
    orderId: String,
    transactionId: String,
    appleOriginalTransactionId: {
      type: String,
      index: true,
      sparse: true,
    },
    appleProductId: String,
    amountPaid: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "INR",
    },
    
    // Renewal Settings
    autoRenew: {
      type: Boolean,
      default: false,
    },
    renewalFailureAttempts: {
      type: Number,
      default: 0,
    },
    lastRenewalAttempt: Date,
    
    // Usage Tracking
    applicationsThisMonth: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastApplicationDate: Date,
    activeApplications: {
      type: Number,
      default: 0,
      min: 0,
    },
    
    // Metadata
    notes: String,
    tags: [String],
    source: String,
  },
  { timestamps: true }
);

// Indexes for common queries
UserSubscriptionSchema.index({ userId: 1, status: 1 }); // Find user's active subscriptions
UserSubscriptionSchema.index({ userId: 1, endDate: -1 }); // Most recent subscription for user
UserSubscriptionSchema.index({ planId: 1, status: 1 }); // Find all subscribers of a plan
UserSubscriptionSchema.index({ endDate: 1, status: 1 }); // Find expiring subscriptions
UserSubscriptionSchema.index({ createdAt: -1 }); // Recent subscriptions

// Virtual for computed isActive property (if not stored)
UserSubscriptionSchema.virtual("isActiveComputed").get(function (this: IUserSubscription) {
  const now = new Date();
  return this.status === SubscriptionStatus.ACTIVE && this.endDate > now;
});

export const UserSubscription =
  mongoose.models.UserSubscription ||
  model<IUserSubscription>("UserSubscription", UserSubscriptionSchema);
