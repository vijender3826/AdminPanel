import mongoose, { Schema, Document, model } from "mongoose";

export type WebinarStatus = "draft" | "scheduled" | "live" | "completed" | "cancelled";

export interface IWebinar extends Document {
  educator: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  category?: string;
  price: number;
  isFree: boolean;
  coverImage?: string;
  scheduleAt: Date;
  hostingPlatform: "zoom" | "agora" | "other";
  status: WebinarStatus;
  commissionEnabled: boolean;
  commissionRate?: number;
  createdAt: Date;
  updatedAt: Date;
}

const WebinarSchema = new Schema<IWebinar>(
  {
    educator: { type: Schema.Types.ObjectId, ref: "Educator", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    category: { type: String, trim: true },
    price: { type: Number, default: 0 },
    isFree: { type: Boolean, default: true },
    coverImage: { type: String },
    scheduleAt: { type: Date, required: true },
    hostingPlatform: { type: String, enum: ["zoom", "agora", "other"], default: "zoom" },
    status: {
      type: String,
      enum: ["draft", "scheduled", "live", "completed", "cancelled"],
      default: "draft",
    },
    commissionEnabled: { type: Boolean, default: false },
    commissionRate: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Webinar = mongoose.models.Webinar || model<IWebinar>("Webinar", WebinarSchema);
