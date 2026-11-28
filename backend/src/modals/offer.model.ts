import mongoose, { Schema, Document, model } from "mongoose";

export enum OfferType {
  OFFER = "offer",
  ANNOUNCEMENT = "announcement",
}

export interface IOffer extends Document {
  title: string;
  description?: string;
  image?: string;
  type: OfferType;
  startDate?: Date;
  endDate?: Date;
  isActive: boolean;
  ctaLink?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OfferSchema = new Schema<IOffer>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    image: { type: String, trim: true },
    type: { type: String, enum: Object.values(OfferType), default: OfferType.OFFER },
    startDate: { type: Date },
    endDate: { type: Date },
    isActive: { type: Boolean, default: true },
    ctaLink: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Offer =
  mongoose.models.Offer || model<IOffer>("Offer", OfferSchema);
