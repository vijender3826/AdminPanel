import mongoose, { Schema, Document, model } from "mongoose";

export interface IReferralCode extends Document {
  code: string;
  createdAt: Date;
  user: mongoose.Types.ObjectId;
}

const ReferralCodeSchema = new Schema<IReferralCode>(
  {
    user: {
      ref: "User",
      unique: true,
      required: true,
      type: Schema.Types.ObjectId,
    },
    code: { type: String, required: true, unique: true, index: true },
  },
  { timestamps: true }
);

export const ReferralCode =
  mongoose.models.ReferralCode ||
  model<IReferralCode>("ReferralCode", ReferralCodeSchema);

export interface IReferralEvent extends Document {
  referrer: mongoose.Types.ObjectId;
  referred: mongoose.Types.ObjectId;
  code: string;
  createdAt: Date;
  bonusCoins: number;
}

const ReferralEventSchema = new Schema<IReferralEvent>(
  {
    referrer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    referred: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    code: { type: String, required: true, index: true },
    bonusCoins: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const ReferralEvent =
  mongoose.models.ReferralEvent ||
  model<IReferralEvent>("ReferralEvent", ReferralEventSchema);
