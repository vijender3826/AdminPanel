import mongoose, { Schema, Document, model } from "mongoose";

export interface IVideoCategory extends Document {
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VideoCategorySchema = new Schema<IVideoCategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    icon: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const VideoCategory =
  mongoose.models.VideoCategory || model<IVideoCategory>("VideoCategory", VideoCategorySchema);
