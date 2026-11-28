import mongoose, { Document, Schema, model } from "mongoose";

export interface IWebFeature extends Document {
  title: string;
  description: string;
  phoneImageUrl?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const WebFeatureSchema = new Schema<IWebFeature>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    phoneImageUrl: {
      type: String,
      trim: true,
      default: "",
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

export const WebFeature = mongoose.models.WebFeature || model<IWebFeature>("WebFeature", WebFeatureSchema);
