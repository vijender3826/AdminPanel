import mongoose, { Schema, Document, model } from "mongoose";

export interface IRewardSpinState extends Document {
  user: mongoose.Types.ObjectId;
  lastSpinDateKey: string;
  spinsUsedToday: number;
  totalSpinsUsed: number;
  totalCoinsWon: number;
  lastSpinAt?: Date;
  lastPrizeCoins?: number;
  lastSegmentIndex?: number;
  lastOutcome?: "win" | "lose";
  createdAt: Date;
  updatedAt: Date;
}

const RewardSpinStateSchema = new Schema<IRewardSpinState>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    lastSpinDateKey: { type: String, default: "" },
    spinsUsedToday: { type: Number, default: 0, min: 0 },
    totalSpinsUsed: { type: Number, default: 0, min: 0 },
    totalCoinsWon: { type: Number, default: 0, min: 0 },
    lastSpinAt: { type: Date },
    lastPrizeCoins: { type: Number, default: 0, min: 0 },
    lastSegmentIndex: { type: Number, default: -1 },
    lastOutcome: { type: String, enum: ["win", "lose"] },
  },
  { timestamps: true }
);

RewardSpinStateSchema.index({ user: 1 }, { unique: true });

export const RewardSpinState =
  mongoose.models.RewardSpinState ||
  model<IRewardSpinState>("RewardSpinState", RewardSpinStateSchema);
