import mongoose, { Schema, Document, model } from "mongoose";
import { UserRole } from "./user.model";

export interface ICampaignCategory extends Document {
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  userType?: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CampaignCategorySchema = new Schema<ICampaignCategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    icon: { type: String, trim: true },
    userType: { type: String, enum: Object.values(UserRole), index: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const CampaignCategory =
  mongoose.models.CampaignCategory || model<ICampaignCategory>("CampaignCategory", CampaignCategorySchema);
