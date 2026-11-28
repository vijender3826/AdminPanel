import mongoose, { Schema, Document, model } from "mongoose";

const GLOBAL_SEO_SLUG = "global";

export interface ISeoMeta extends Document {
  createdAt: Date;
  updatedAt: Date;
  pageSlug: string;
  siteTitleTemplate?: string;
  ogTitle?: string;
  ogType?: string;
  ogUrl?: string;
  ogImage?: string;
  metaTitle?: string;
  ogDescription?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  twitterCard?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  noFollow?: boolean;
  favicon?: string;
  googleTagManagerId?: string;
  googleTagManagerHeadId?: string;
  googleTagManagerBodyId?: string;
  robotsTxt?: string;
  sitemapXml?: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  linkedinUrl?: string;
}

const SeoSchema = new Schema<ISeoMeta>(
  {
    siteTitleTemplate: { type: String, trim: true },
    ogTitle: { type: String, trim: true },
    ogType: { type: String, trim: true, default: "website" },
    ogUrl: { type: String, trim: true },
    ogImage: { type: String, trim: true },
    metaKeywords: [{ type: String, trim: true }],
    ogDescription: { type: String, trim: true },
    metaTitle: {
      type: String,
      trim: true,
      required(this: ISeoMeta) {
        return this.pageSlug !== GLOBAL_SEO_SLUG;
      },
    },
    metaDescription: {
      type: String,
      trim: true,
      required(this: ISeoMeta) {
        return this.pageSlug !== GLOBAL_SEO_SLUG;
      },
    },
    twitterTitle: { type: String, trim: true },
    twitterDescription: { type: String, trim: true },
    twitterImage: { type: String, trim: true },
    twitterCard: { type: String, trim: true, default: "summary_large_image" },
    canonicalUrl: { type: String, trim: true },
    noIndex: { type: Boolean, default: false },
    noFollow: { type: Boolean, default: false },
    favicon: { type: String, trim: true },
    googleTagManagerId: { type: String, trim: true },
    googleTagManagerHeadId: { type: String, trim: true },
    googleTagManagerBodyId: { type: String, trim: true },
    robotsTxt: { type: String, trim: true },
    sitemapXml: { type: String, trim: true },
    instagramUrl: { type: String, trim: true },
    youtubeUrl: { type: String, trim: true },
    linkedinUrl: { type: String, trim: true },
    pageSlug: {
      type: String,
      trim: true,
      unique: true,
      required: true,
      lowercase: true,
    },
  },
  { timestamps: true }
);

export const SeoMeta =
  mongoose.models.SeoMeta || model<ISeoMeta>("SeoMeta", SeoSchema);
