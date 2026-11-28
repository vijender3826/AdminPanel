import mongoose, { Document, Schema, model } from "mongoose";

export interface IWebContact extends Document {
  name: string;
  email: string;
  phone: string;
  message: string;
  status: "pending" | "read" | "responded";
  createdAt: Date;
  updatedAt: Date;
}

const WebContactSchema = new Schema<IWebContact>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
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
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "read", "responded"],
      default: "pending",
    },
  },
  { timestamps: true },
);

// Index for common queries
// WebContactSchema.index({ status: 1, createdAt: -1 }); // Removed duplicate
WebContactSchema.index({ email: 1 });

export const WebContact =
  mongoose.models.WebContact ||
  model<IWebContact>("WebContact", WebContactSchema);
