import mongoose, { Schema, Document, model } from "mongoose";

// Payment Order Statuses (pending means by paid by creator , received means payment received by creator, distributed means payments sent to acceptors)
export type PaymentOrderStatus = "pending" | "received" | "distributed" | "failed" | "cancelled";
export type PaymentType = "commission" | "budget";

export interface ICampaignPaymentOrder extends Document {
  // Campaign & Creator Info
  campaignId: mongoose.Types.ObjectId;
  creatorId: mongoose.Types.ObjectId;

  // Payment Type - NEW: distinguish between commission and budget payments
  paymentType?: PaymentType; // "commission" or "budget"

  // Payment Details
  budgetForAcceptors: number; // The budget specified by creator (what acceptors will receive - does NOT include commission)
  totalAmount: number; // What creator must pay for this order, including GST
  adminCommissionType: "percentage" | "fixed";
  adminCommissionValue: number;
  adminCommissionAmount: number; // Commission calculated before GST
  gstPercentage?: number;
  gstAmount?: number;
  acceptorShareAmount: number; // Amount to be split among acceptors (= budgetForAcceptors)
  currency: string;
  coinDiscountCoins?: number;
  coinDiscountAmount?: number;
  coinDiscountStatus?: "applied" | "refunded" | "none";

  // Acceptor Info (at the time of order creation)
  maxAcceptors: number; // Max acceptors defined for campaign
  acceptedAcceptorsCount: number; // Will be updated when acceptors accept
  acceptorPaymentEach: number; // Will be calculated: acceptorShareAmount / acceptedAcceptorsCount

  // Status
  status: PaymentOrderStatus;
  orderDate: Date;
  paymentReceivedDate?: Date;
  distributionDate?: Date;

  // Transaction Reference
  transactionIds?: mongoose.Types.ObjectId[]; // References to CampaignPaymentTransaction

  // Notes
  notes?: string;

  createdAt: Date;
  updatedAt: Date;
}

const CampaignPaymentOrderSchema = new Schema<ICampaignPaymentOrder>(
  {
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
      index: true,
    },
    creatorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Payment Type - NEW: distinguish between commission and budget payments
    paymentType: {
      type: String,
      enum: ["commission", "budget"],
      description: "Type of payment: commission (platform fee) or budget (acceptor payments)",
    },

    // Payment Details
    budgetForAcceptors: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    adminCommissionType: {
      type: String,
      enum: ["percentage", "fixed"],
      default: "percentage",
      required: true,
    },
    adminCommissionValue: { type: Number, required: true, min: 0 },
    adminCommissionAmount: { type: Number, required: true, min: 0 },
    gstPercentage: { type: Number, default: 0, min: 0, max: 100 },
    gstAmount: { type: Number, default: 0, min: 0 },
    acceptorShareAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    coinDiscountCoins: { type: Number, default: 0, min: 0 },
    coinDiscountAmount: { type: Number, default: 0, min: 0 },
    coinDiscountStatus: {
      type: String,
      enum: ["applied", "refunded", "none"],
      default: "none",
    },

    // Acceptor Info
    maxAcceptors: { type: Number, required: true, min: 1 },
    acceptedAcceptorsCount: { type: Number, default: 0, min: 0 },
    acceptorPaymentEach: { type: Number, default: 0, min: 0 },

    // Status
    status: {
      type: String,
      enum: ["pending", "received", "distributed", "failed", "cancelled"],
      default: "pending",
    },
    orderDate: { type: Date, default: Date.now },
    paymentReceivedDate: { type: Date },
    distributionDate: { type: Date },

    // Transactions
    transactionIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "CampaignPaymentTransaction",
      },
    ],

    // Notes
    notes: { type: String },
  },
  { timestamps: true }
);

CampaignPaymentOrderSchema.index({ campaignId: 1, creatorId: 1 });
CampaignPaymentOrderSchema.index({ status: 1 });

export const CampaignPaymentOrder =
  mongoose.models.CampaignPaymentOrder ||
  model<ICampaignPaymentOrder>("CampaignPaymentOrder", CampaignPaymentOrderSchema);
