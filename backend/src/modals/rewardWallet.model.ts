import mongoose, { Schema, Document, model } from "mongoose";

export enum WalletStatus {
  ACTIVE = "active",
  SUSPENDED = "suspended",
}

export interface IConversionHistory {
  coinsUsed: number;
  amountConverted: number;
  conversionRate: number;
  timestamp: Date;
}

export interface IRewardWallet extends Document {
  user: mongoose.Types.ObjectId;
  balanceCoins: number;
  spinCredits: number;
  balanceAmount: number; // Money balance in rupees (or configured currency)
  lifetimeEarned: number; // Lifetime coins earned
  lifetimeConverted: number; // Lifetime coins converted to money
  lifetimeRedeemed: number; // Lifetime coins spent/redeemed
  lifetimeSpinEarned: number; // Lifetime spin credits earned
  lifetimeSpinRedeemed: number; // Lifetime spin credits used at payment time
  lifetimeMoneyEarned: number; // Total money earned from conversions
  conversions: IConversionHistory[]; // History of coin-to-money conversions
  status: WalletStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ConversionHistorySchema = new Schema<IConversionHistory>(
  {
    coinsUsed: { type: Number, required: true },
    amountConverted: { type: Number, required: true },
    conversionRate: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

const RewardWalletSchema = new Schema<IRewardWallet>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    balanceCoins: { type: Number, default: 0 },
    spinCredits: { type: Number, default: 0 },
    balanceAmount: { type: Number, default: 0 }, // Money in wallet
    lifetimeEarned: { type: Number, default: 0 },
    lifetimeConverted: { type: Number, default: 0 }, // Coins converted
    lifetimeRedeemed: { type: Number, default: 0 },
    lifetimeSpinEarned: { type: Number, default: 0 },
    lifetimeSpinRedeemed: { type: Number, default: 0 },
    lifetimeMoneyEarned: { type: Number, default: 0 }, // Money from conversions
    conversions: [ConversionHistorySchema],
    status: {
      type: String,
      enum: Object.values(WalletStatus),
      default: WalletStatus.ACTIVE,
    },
  },
  { timestamps: true }
);

RewardWalletSchema.index({ user: 1 }, { unique: true });

export const RewardWallet =
  mongoose.models.RewardWallet ||
  model<IRewardWallet>("RewardWallet", RewardWalletSchema);
