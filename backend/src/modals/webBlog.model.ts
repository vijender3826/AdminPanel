import mongoose, { Document, Schema, model } from "mongoose";

export interface IWebBlog extends Document {
  title: string;
  slug: string;
  description: string;
  content: string;
  category: string;
  imageUrl?: string;
  readTime: number; // in minutes
  date: Date;
  isActive: boolean;
  isFeature: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const WebBlogSchema = new Schema<IWebBlog>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 500,
    },
    content: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    readTime: {
      type: Number,
      default: 5,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeature: {
      type: Boolean,
      default: false,
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  { timestamps: true }
);

export const WebBlog = mongoose.models.WebBlog || model<IWebBlog>("WebBlog", WebBlogSchema);
