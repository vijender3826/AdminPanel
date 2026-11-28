import mongoose, { Document, Schema, model } from "mongoose";

export interface IWebFaq extends Document {
  question: string;
  answer: string;
  category?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const WebFaqSchema = new Schema<IWebFaq>(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },
    answer: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      trim: true,
      default: "General",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  { timestamps: true }
);

export const WebFaq = mongoose.models.WebFaq || model<IWebFaq>("WebFaq", WebFaqSchema);
