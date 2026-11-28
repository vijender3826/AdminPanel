import mongoose, { Schema, Document, model } from "mongoose";

export type TransactionType = "admin_commission" | "acceptor_payment" | "refund";
export type TransactionStatus = "pending" | "completed" | "failed" | "cancelled";

export interface ICampaignPaymentTransaction extends Document {
  // Order & Campaign Info
  paymentOrderId: mongoose.Types.ObjectId;
  campaignId: mongoose.Types.ObjectId;

  // Transaction Details
  transactionType: TransactionType;
  recipientId: mongoose.Types.ObjectId; // Admin ID for commission, Acceptor ID for payment
  recipientType: "admin" | "acceptor";
  amount: number;
  currency: string;

  // Status
  status: TransactionStatus;
  processedAt?: Date;

  // Payment Method & Details
  paymentMethod?: string;
  referenceNumber?: string;

  // Creator & Delivery Info
  creatorId: mongoose.Types.ObjectId;
  acceptorId?: mongoose.Types.ObjectId; // For acceptor payments
  deliveryApprovedAt?: Date;

  // Notes
  notes?: string;

  createdAt: Date;
  updatedAt: Date;
}

const CampaignPaymentTransactionSchema = new Schema<ICampaignPaymentTransaction>(
  {
    paymentOrderId: {
      type: Schema.Types.ObjectId,
      ref: "CampaignPaymentOrder",
      required: true,
      index: true,
    },
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
      index: true,
    },

    // Transaction Details
    transactionType: {
      type: String,
      enum: ["admin_commission", "acceptor_payment", "refund"],
      required: true,
    },
    recipientId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    recipientType: {
      type: String,
      enum: ["admin", "acceptor"],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },

    // Status
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "cancelled"],
      default: "pending",
    },
    processedAt: { type: Date },

    // Payment Method
    paymentMethod: { type: String },
    referenceNumber: { type: String, index: true, sparse: true },

    // Creator & Acceptor
    creatorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    acceptorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
      sparse: true,
    },
    deliveryApprovedAt: { type: Date },

    // Notes
    notes: { type: String },
  },
  { timestamps: true }
);

CampaignPaymentTransactionSchema.index({
  paymentOrderId: 1,
  recipientId: 1,
});
CampaignPaymentTransactionSchema.index({ status: 1 });
CampaignPaymentTransactionSchema.index({ transactionType: 1 });

export const CampaignPaymentTransaction =
  mongoose.models.CampaignPaymentTransaction ||
  model<ICampaignPaymentTransaction>(
    "CampaignPaymentTransaction",
    CampaignPaymentTransactionSchema
  );
