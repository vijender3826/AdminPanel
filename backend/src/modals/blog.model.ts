import mongoose, { Schema, Document, model } from "mongoose";
import { IBlogCategory } from "./blogCategory.model";

export interface IBlog extends Document {
  title: string;
  slug: string;
  summary?: string;
  content: string;
  featureImage: string;
  category: mongoose.Types.ObjectId | IBlogCategory;
  tags?: string[];
  isPublished: boolean;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const BlogSchema = new Schema<IBlog>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, trim: true },
    content: { type: String, required: true },
    featureImage: { type: String, required: true, trim: true },
    category: {
      type: Schema.Types.ObjectId,
      ref: "BlogCategory",
      required: true,
      index: true,
    },
    tags: [{ type: String, trim: true }],
    isPublished: { type: Boolean, default: false },
    publishedAt: { type: Date },
  },
  { timestamps: true }
);

BlogSchema.pre<IBlog>("save", function (next) {
  if (this.isPublished && !this.publishedAt) this.publishedAt = new Date();
  next();
});

export const Blog = mongoose.models.Blog || model<IBlog>("Blog", BlogSchema);
