import mongoose, { Schema, Document, model } from "mongoose";

export enum RedemptionStatus {
  PENDING = "pending",
  SUCCEEDED = "succeeded",
  FAILED = "failed",
  REFUNDED = "refunded",
}

export interface IVoucherRedemption extends Document {
  user: mongoose.Types.ObjectId;
  voucher: mongoose.Types.ObjectId;
  costCoins: number;
  status: RedemptionStatus;
  providerPayload?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const VoucherRedemptionSchema = new Schema<IVoucherRedemption>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    voucher: { type: Schema.Types.ObjectId, ref: "Voucher", required: true },
    costCoins: { type: Number, required: true },
    status: {
      type: String,
      enum: Object.values(RedemptionStatus),
      default: RedemptionStatus.PENDING,
    },
    providerPayload: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const VoucherRedemption =
  mongoose.models.VoucherRedemption ||
  model<IVoucherRedemption>("VoucherRedemption", VoucherRedemptionSchema);
