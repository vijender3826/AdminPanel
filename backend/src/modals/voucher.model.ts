import mongoose, { Schema, Document, model } from "mongoose";

export enum VoucherProvider {
  GYFTR = "gyftr",
  EXTERNAL = "external",
}

export enum VoucherStatus {
  AVAILABLE = "available",
  RESERVED = "reserved",
  ISSUED = "issued",
  FAILED = "failed",
}

export interface IVoucher extends Document {
  skuId: string;
  provider: VoucherProvider;
  faceValue: number;
  costCoins: number;
  status: VoucherStatus;
  code?: string;
  user?: mongoose.Types.ObjectId;
  reservationId?: string;
  expiresAt?: Date;
  issuedAt?: Date;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const VoucherSchema = new Schema<IVoucher>(
  {
    skuId: { type: String, required: true },
    provider: {
      type: String,
      enum: Object.values(VoucherProvider),
      default: VoucherProvider.GYFTR,
    },
    faceValue: { type: Number, required: true },
    costCoins: { type: Number, required: true },
    status: {
      type: String,
      enum: Object.values(VoucherStatus),
      default: VoucherStatus.AVAILABLE,
    },
    code: { type: String },
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    reservationId: { type: String },
    expiresAt: { type: Date },
    issuedAt: { type: Date },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

VoucherSchema.index({ skuId: 1, provider: 1 });

export const Voucher =
  mongoose.models.Voucher || model<IVoucher>("Voucher", VoucherSchema);
