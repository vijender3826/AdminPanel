import mongoose, { Schema, Document, model } from "mongoose";

export interface ICampaignMetric extends Document {
  campaign: mongoose.Types.ObjectId;
  assignment: mongoose.Types.ObjectId;
  platform: "instagram" | "youtube" | "facebook" | "other";
  metrics: {
    likes?: number;
    comments?: number;
    shares?: number;
    saves?: number;
    views?: number;
    watchTime?: number;
    reach?: number;
    interactions?: number;
    linkClicks?: number;
    conversions?: number;
    revenue?: number;
  };
  demographics?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const CampaignMetricSchema = new Schema<ICampaignMetric>(
  {
    campaign: { type: Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
    assignment: { type: Schema.Types.ObjectId, ref: "CampaignAssignment", required: true },
    platform: {
      type: String,
      enum: ["instagram", "youtube", "facebook", "other"],
      default: "instagram",
    },
    metrics: { type: Schema.Types.Mixed, default: {} },
    demographics: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const CampaignMetric =
  mongoose.models.CampaignMetric ||
  model<ICampaignMetric>("CampaignMetric", CampaignMetricSchema);
