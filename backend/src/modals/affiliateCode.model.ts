import mongoose, { Schema, Document } from "mongoose";

export interface IAffiliateCode extends Document {
  code: string;
  campaign: Schema.Types.ObjectId;
  assignment: Schema.Types.ObjectId;
  influencer?: Schema.Types.ObjectId;
  commissionRate?: number;
  active: boolean;
  clicks: number;
  conversions: number;
  revenue: number;
  payoutAccrued: number;
  lastUsedAt?: Date;
}

const AffiliateCodeSchema = new Schema<IAffiliateCode>(
  {
    code: { type: String, required: true, unique: true, index: true },
    campaign: { type: Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
    assignment: { type: Schema.Types.ObjectId, ref: "CampaignAssignment", required: true, index: true },
    influencer: { type: Schema.Types.ObjectId, ref: "Influencer", index: true },
    commissionRate: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    clicks: { type: Number, default: 0 },
    conversions: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 },
    payoutAccrued: { type: Number, default: 0 },
    lastUsedAt: { type: Date },
  },
  { timestamps: true }
);

const AffiliateCode =
  mongoose.models.AffiliateCode ||
  mongoose.model<IAffiliateCode>("AffiliateCode", AffiliateCodeSchema);

export default AffiliateCode;
