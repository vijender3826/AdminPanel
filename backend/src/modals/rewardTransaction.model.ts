import mongoose, { Schema, Document, model } from "mongoose";

export enum TransactionType {
  EARN = "earn",
  SPEND = "spend",
  ADJUST = "adjust",
  REFUND = "refund",
}

export enum TransactionSource {
  SPIN = "spin",
  TRIVIA = "trivia",
  MINI_GAME = "mini_game",
  VOUCHER_REDEEM = "voucher_redeem",
  MANUAL = "manual",
  REFERRAL_SIGNUP = "referral_signup",
  CHECKOUT_SHOUTOUT = "checkout_shoutout",
  CHECKOUT_CAMPAIGN = "checkout_campaign",
  CHECKOUT_REFUND = "checkout_refund",
  PROFILE_UNLOCK = "profile_unlock",
}

export interface IRewardTransaction extends Document {
  user: mongoose.Types.ObjectId;
  type: TransactionType;
  source: TransactionSource;
  coins: number;
  referenceId?: string;
  metadata?: Record<string, any>;
  balanceAfter?: number;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RewardTransactionSchema = new Schema<IRewardTransaction>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: Object.values(TransactionType),
      required: true,
    },
    source: {
      type: String,
      enum: Object.values(TransactionSource),
      required: true,
    },
    coins: { type: Number, required: true },
    referenceId: { type: String },
    metadata: { type: Schema.Types.Mixed },
    balanceAfter: { type: Number },
    idempotencyKey: { type: String, index: true },
  },
  { timestamps: true }
);

RewardTransactionSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, sparse: true }
);

export const RewardTransaction =
  mongoose.models.RewardTransaction ||
  model<IRewardTransaction>("RewardTransaction", RewardTransactionSchema);
