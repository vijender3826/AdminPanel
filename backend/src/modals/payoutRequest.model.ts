import mongoose, { Schema, Document } from "mongoose";

export type PayoutStatus =
  | "in_progress"
  | "pending"
  | "approved"
  | "completed"
  | "rejected";

export interface IPayoutRequest extends Document {
  amount: number;
  notes?: string;
  currency: string;
  processedAt?: Date;
  paymentReference?: string;
  transactionId?: string;
  processedBy?: Schema.Types.ObjectId;
  destination?: string;
  status: PayoutStatus;
  meta?: Record<string, any>;
  userId: Schema.Types.ObjectId;
  method?: "razorpay" | "stripe" | "bank";
}

const PayoutRequestSchema = new Schema<IPayoutRequest>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["in_progress", "pending", "approved", "completed", "rejected"],
      default: "in_progress",
      index: true,
    },
    method: { type: String, enum: ["razorpay", "stripe", "bank"] },
    destination: { type: String },
    meta: { type: Schema.Types.Mixed },
    notes: { type: String },
    processedAt: { type: Date },
    paymentReference: { type: String },
    transactionId: { type: String },
    processedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true }
);

const PayoutRequest =
  mongoose.models.PayoutRequest ||
  mongoose.model<IPayoutRequest>("PayoutRequest", PayoutRequestSchema);

export default PayoutRequest;
