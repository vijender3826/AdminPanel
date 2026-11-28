import mongoose, { Document, Schema, model } from "mongoose";

export interface IWebEnquiry extends Document {
  userType: "user" | "brands" | "influence" | "videographer";
  name: string;
  email: string;
  phone: string;
  status: "pending" | "contacted" | "completed";

  // Type-specific fields stored flexibly
  userDetails?: {
    wishInfluencer?: string;
    wishType?: string;
    message?: string;
  };

  brandDetails?: {
    brandName?: string;
    website?: string;
    industry?: string;
    budgetRange?: string;
    campaignType?: string;
  };

  influenceDetails?: {
    platform?: string;
    followers?: string;
    niche?: string;
    portfolio?: string;
  };

  videographerDetails?: {
    serviceType?: string;
    experience?: string;
    equipment?: string;
    dailyRate?: string;
    portfolio?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}

const WebEnquirySchema = new Schema<IWebEnquiry>(
  {
    userType: {
      type: String,
      enum: ["user", "brands", "influence", "videographer"],
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "contacted", "completed"],
      default: "pending",
    },

    // User enquiry fields
    userDetails: {
      wishInfluencer: { type: String, default: "" },
      wishType: { type: String, default: "" },
      message: { type: String, default: "" },
    },

    // Brand enquiry fields
    brandDetails: {
      brandName: { type: String, default: "" },
      website: { type: String, default: "" },
      industry: { type: String, default: "" },
      budgetRange: { type: String, default: "" },
      campaignType: { type: String, default: "" },
    },

    // Influencer enquiry fields
    influenceDetails: {
      platform: { type: String, default: "" },
      followers: { type: String, default: "" },
      niche: { type: String, default: "" },
      portfolio: { type: String, default: "" },
    },

    // Videographer enquiry fields
    videographerDetails: {
      serviceType: { type: String, default: "" },
      experience: { type: String, default: "" },
      equipment: { type: String, default: "" },
      dailyRate: { type: String, default: "" },
      portfolio: { type: String, default: "" },
    },
  },
  { timestamps: true },
);

// Index for common queries
WebEnquirySchema.index({ userType: 1, status: 1 });
WebEnquirySchema.index({ email: 1 });
WebEnquirySchema.index({ createdAt: -1 });

export const WebEnquiry =
  mongoose.models.WebEnquiry ||
  model<IWebEnquiry>("WebEnquiry", WebEnquirySchema);
