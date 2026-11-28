import mongoose, { Schema, Document, model } from "mongoose";

export type TransactionType = "campaign_payment" | "shoutout_payment" | "refund" | "wallet_credit" | "wallet_debit";
export type TransactionStatus = "pending" | "completed" | "failed" | "cancelled";
export type TransactionPaymentStatus = "pending" | "paid" | "failed" | "refunded" | "cancelled";
export type TransactionSource = "campaign" | "shoutout" | "wallet" | "subscription" | "referral" | "reward";

export interface ITransaction extends Document {
  // Basic Info
  transactionId: string; // Unique transaction ID (e.g., TXN-20250101-001)
  type: TransactionType;
  source: TransactionSource;
  status: TransactionStatus;
  paymentStatus?: TransactionPaymentStatus;
  
  // User/Entity References
  userId: mongoose.Types.ObjectId; // Primary user making/receiving transaction
  relatedUserId?: mongoose.Types.ObjectId; // Secondary user (for two-way transactions)
  
  // Related Documents
  campaignId?: mongoose.Types.ObjectId;
  shoutoutId?: mongoose.Types.ObjectId;
  paymentOrderId?: mongoose.Types.ObjectId;
  paymentTransactionId?: mongoose.Types.ObjectId;
  
  // Amount Details
  amount: number;
  currency: string;
  
  // Payment Details
  paymentMethod?: string; // "razorpay", "wallet", "bank_transfer", etc.
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  referenceNumber?: string;
  
  // Breakdown (for fees, commissions, etc.)
  breakdown?: {
    baseAmount?: number;
    platformFee?: number;
    tax?: number;
    discount?: number;
    coinDiscount?: {
      coinsUsed: number;
      amountSaved: number;
    };
  };
  
  // Recipient Details (if different from user)
  recipientId?: mongoose.Types.ObjectId;
  recipientType?: "admin" | "brand" | "influencer" | "videographer" | "user";
  
  // Timestamps
  initiatedAt: Date;
  completedAt?: Date;
  failedAt?: Date;
  cancelledAt?: Date;
  
  // Additional Info
  description?: string;
  notes?: string;
  metadata?: Record<string, any>;
  
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["campaign_payment", "shoutout_payment", "refund", "wallet_credit", "wallet_debit"],
      required: true,
      index: true,
    },
    source: {
      type: String,
      enum: ["campaign", "shoutout", "wallet", "subscription", "referral", "reward"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "cancelled"],
      default: "pending",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded", "cancelled"],
      default: "pending",
      index: true,
    },
    
    // User References
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    relatedUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
      sparse: true,
    },
    
    // Document References
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      index: true,
      sparse: true,
    },
    shoutoutId: {
      type: Schema.Types.ObjectId,
      ref: "Shoutout",
      index: true,
      sparse: true,
    },
    paymentOrderId: {
      type: Schema.Types.ObjectId,
      ref: "CampaignPaymentOrder",
      index: true,
      sparse: true,
    },
    paymentTransactionId: {
      type: Schema.Types.ObjectId,
      ref: "CampaignPaymentTransaction",
      index: true,
      sparse: true,
    },
    
    // Amount
    amount: {
      type: Number,
      required: true,
      min: 0,
      index: true,
    },
    currency: {
      type: String,
      default: "INR",
    },
    
    // Payment Details
    paymentMethod: {
      type: String,
      enum: ["razorpay", "wallet", "bank_transfer", "upi", "card"],
      sparse: true,
    },
    razorpayOrderId: {
      type: String,
      index: true,
      sparse: true,
    },
    razorpayPaymentId: {
      type: String,
      index: true,
      sparse: true,
    },
    razorpaySignature: String,
    referenceNumber: {
      type: String,
      index: true,
      sparse: true,
    },
    
    // Breakdown
    breakdown: {
      baseAmount: Number,
      platformFee: Number,
      tax: Number,
      discount: Number,
      coinDiscount: {
        coinsUsed: Number,
        amountSaved: Number,
      },
    },
    
    // Recipient
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
      sparse: true,
    },
    recipientType: {
      type: String,
      enum: ["admin", "brand", "influencer", "videographer", "user"],
      sparse: true,
    },
    
    // Timestamps
    initiatedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    completedAt: {
      type: Date,
      index: true,
      sparse: true,
    },
    failedAt: {
      type: Date,
      sparse: true,
    },
    cancelledAt: {
      type: Date,
      sparse: true,
    },
    
    // Additional
    description: String,
    notes: String,
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Compound indexes for better query performance
TransactionSchema.index({ userId: 1, createdAt: -1 });
TransactionSchema.index({ status: 1, createdAt: -1 });
TransactionSchema.index({ type: 1, status: 1, createdAt: -1 });
TransactionSchema.index({ campaignId: 1, status: 1 });
TransactionSchema.index({ shoutoutId: 1, status: 1 });
TransactionSchema.index({ userId: 1, status: 1, createdAt: -1 });

export const Transaction = model<ITransaction>("Transaction", TransactionSchema);
export default Transaction;
