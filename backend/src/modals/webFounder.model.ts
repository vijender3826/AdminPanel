import mongoose, { Document, Schema, model } from "mongoose";

export interface IWebFounder extends Document {
  name: string;
  title: string;
  description: string;
  imageUrl?: string;
  socialLinks?: {
    linkedin?: string;
    twitter?: string;
    instagram?: string;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WebFounderSchema = new Schema<IWebFounder>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    socialLinks: {
      type: {
        linkedin: { type: String, trim: true },
        twitter: { type: String, trim: true },
        instagram: { type: String, trim: true },
      },
      default: {},
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export const WebFounder = mongoose.models.WebFounder || model<IWebFounder>("WebFounder", WebFounderSchema);
