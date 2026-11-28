import { IFaqCategory } from "./faqcategory.model";
import mongoose, { Schema, Document, model } from "mongoose";

/**
 * Visibility types for FAQ
 * "all" = Show to all users (general/public)
 * "brand", "influencer", "videographer", "user" = Show only to specific user types
 */
export type FaqVisibility = "all" | "brand" | "influencer" | "videographer" | "user";

/**
 * FAQ Schema & Interface
 */
export interface IFaq extends Document {
  answer: string;
  createdAt: Date;
  updatedAt: Date;
  question: string;
  isActive: boolean;
  pageSlug?: string;
  category: mongoose.Types.ObjectId | IFaqCategory;
  visibilityFor?: FaqVisibility; // Single user type who can see this FAQ
}

const FaqSchema = new Schema<IFaq>(
  {
    isActive: { type: Boolean, default: true },
    answer: { type: String, required: true, trim: true },
    question: { type: String, required: true, trim: true },
    pageSlug: { type: String, trim: true },
    category: { type: Schema.Types.ObjectId, ref: "FaqCategory", required: true },
    visibilityFor: {
      type: String,
      enum: ["all", "brand", "influencer", "videographer", "user"],
      default: "all", // By default, visible to all users
    },
  },
  { timestamps: true }
);

export const Faq = mongoose.models.Faq || model<IFaq>("Faq", FaqSchema);
