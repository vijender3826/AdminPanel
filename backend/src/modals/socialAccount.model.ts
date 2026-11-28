import mongoose, { Document, Schema } from "mongoose";

export interface ISocialAccount extends Document {
  userId: Schema.Types.ObjectId;
  platform: "instagram" | "youtube" | "facebook" | "twitter" | "tiktok";
  username: string;
  followers?: number;
  engagementRate?: number;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: Date;
  meta?: Record<string, any>;
}

const SocialAccountSchema = new Schema<ISocialAccount>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ["instagram", "youtube", "facebook", "twitter", "tiktok"],
      required: true,
      index: true,
    },
    username: { type: String, required: true, index: true },
    followers: Number,
    engagementRate: Number,
    accessToken: String,
    refreshToken: String,
    expiresAt: Date,
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

SocialAccountSchema.index({ userId: 1, platform: 1 }, { unique: true });

const SocialAccount = mongoose.model<ISocialAccount>(
  "SocialAccount",
  SocialAccountSchema
);
export default SocialAccount;
