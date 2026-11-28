import mongoose, { Schema, Document, model } from "mongoose";

export type CourseStatus = "draft" | "published" | "archived";

export interface ICourse extends Document {
  educator: mongoose.Types.ObjectId;
  title: string;
  price: number;
  isFree: boolean;
  category?: string;
  coverImage?: string;
  description?: string;
  status: CourseStatus;
  commissionRate?: number;
  commissionEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CourseSchema = new Schema<ICourse>(
  {
    educator: {
      type: Schema.Types.ObjectId,
      ref: "Educator",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    category: { type: String, trim: true },
    price: { type: Number, default: 0 },
    isFree: { type: Boolean, default: true },
    coverImage: { type: String },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
    commissionEnabled: { type: Boolean, default: false },
    commissionRate: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Course =
  mongoose.models.Course || model<ICourse>("Course", CourseSchema);
