import { profileStatusNotifier } from "./plugins/profileStatusNotifier";
import mongoose, { Document, Schema } from "mongoose";
import { UserRole } from "./user.model";

export type ContentCategory =
  | "fashion"
  | "lifestyle"
  | "tech"
  | "food"
  | "travel"
  | "fitness"
  | "beauty"
  | "gaming"
  | "education"
  | "entertainment"
  | "business"
  | "health"
  | "sports"
  | "music"
  | "art"
  | "other";

export type ContentStyle =
  | "casual"
  | "professional"
  | "creative"
  | "minimalist"
  | "vibrant"
  | "cinematic"
  | "documentary"
  | "tutorial"
  | "vlog"
  | "aesthetic"
  | "edgy"
  | "elegant"
  | "fun"
  | "other";

export type PortfolioCollabType =
  | "product-launch"
  | "sponsored-content"
  | "brand-collaboration"
  | "testimonial"
  | "product-review"
  | "tutorial"
  | "campaign"
  | "partnership"
  | "other";

export type PortfolioVisibility = "public" | "private";

export interface ICollaborationInfo {
  brandName?: string;
  brandUrl?: string;
  description?: string;
}

export interface IPortfolioItem {
  url: string;
  type: "image" | "video";
  caption?: string;
  title?: string;
  contentCategory?: ContentCategory;
  contentStyle?: ContentStyle;
  shortBio?: string;
  collaborationInfo?: ICollaborationInfo;
  collabType?: PortfolioCollabType;
  visibility?: PortfolioVisibility;
}

export interface IInstagramMedia {
  id: string;
  mediaType?: string;
  mediaUrl?: string;
  thumbnailUrl?: string;
  permalink?: string;
  caption?: string;
  likeCount?: number;
  commentsCount?: number;
  timestamp?: Date;
}

export interface IInfluencer extends Document {
  userId: Schema.Types.ObjectId;
  city?: string;
  state?: string;
  country?: string;
  bio?: string;
  niches?: string[];
  languages?: string[];
  platforms?: {
    instagram?: {
      handle?: string;
      // Instagram Stats (embedded)
      username?: string;
      fullName?: string;
      profileBio?: string;
      followers?: number;
      following?: number;
      posts?: number;
      profilePic?: string;
      isPrivate?: boolean;
      isVerified?: boolean;
      source?: "api" | "puppeteer";
      lastFetchedAt?: Date;
      verificationStatus?: "verified" | "unverified" | "error";
      isInstagramVerified?: boolean;
      instagramVerifyKey?: string | null;
      instagramVerifyKeyExpiresAt?: Date | null;
      instagramVerifiedAt?: Date | null;
      errorMessage?: string;
      // Latest public posts (Meta Business Discovery API)
      recentMedia?: IInstagramMedia[];
      recentMediaFetchedAt?: Date | null;
      recentMediaError?: string | null;
    };
    youtube?: {
      handle?: string;
      subscribers?: number;
      engagementRate?: number;
    };
    facebook?: {
      handle?: string;
      followers?: number;
      engagementRate?: number;
    };
  };
  followers?: number;
  engagementRate?: number;
  insights?: {
    topCountries?: string[];
    genderSplit?: { male?: number; female?: number; other?: number };
    ageGroups?: { range: string; percent: number }[];
  };
  portfolio?: IPortfolioItem[];
  shoutout?: {
    price?: number;
    deliveryDays?: number;
    isEnabled?: boolean;
    voiceMinPrice?: number;
    videoMinPrice?: number;
    textMinPrice?: number;
  };
  isApproved: boolean;
  birthdayWishesEnabled?: boolean;
  earnings?: {
    total?: number;
    pending?: number;
    available?: number;
  };
  status?: "approved" | "rejected" | "pending";
}

const InfluencerSchema = new Schema<IInfluencer>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },
    bio: { type: String, trim: true },
    niches: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    platforms: {
      instagram: {
        handle: { type: String },
        // Instagram Stats (embedded)
        username: { type: String },
        fullName: { type: String },
        profileBio: { type: String },
        followers: { type: Number, default: 0 },
        following: { type: Number, default: 0 },
        posts: { type: Number, default: 0 },
        profilePic: { type: String },
        isPrivate: { type: Boolean, default: false },
        isVerified: { type: Boolean, default: false },
        source: { type: String, enum: ["api", "puppeteer"], default: "api" },
        lastFetchedAt: { type: Date },
        verificationStatus: {
          type: String,
          enum: ["verified", "unverified", "error"],
          default: "unverified",
        },
        isInstagramVerified: { type: Boolean, default: false },
        instagramVerifyKey: { type: String, default: null, index: true, sparse: true },
        instagramVerifyKeyExpiresAt: { type: Date, default: null },
        instagramVerifiedAt: { type: Date, default: null },
        errorMessage: { type: String },
        recentMedia: {
          type: [
            {
              _id: false,
              id: { type: String, required: true },
              mediaType: { type: String }, // IMAGE | VIDEO | CAROUSEL_ALBUM
              mediaUrl: { type: String },
              thumbnailUrl: { type: String },
              permalink: { type: String },
              caption: { type: String },
              likeCount: { type: Number },
              commentsCount: { type: Number },
              timestamp: { type: Date },
            },
          ],
          default: undefined,
        },
        recentMediaFetchedAt: { type: Date, default: null },
        recentMediaError: { type: String, default: null },
      },
      youtube: {
        handle: { type: String, index: true, sparse: true },
        subscribers: Number,
        engagementRate: Number,
      },
      facebook: {
        handle: { type: String, index: true, sparse: true },
        followers: Number,
        engagementRate: Number,
      },
    },
    followers: Number,
    engagementRate: Number,
    insights: {
      topCountries: [String],
      genderSplit: {
        male: Number,
        female: Number,
        other: Number,
      },
      ageGroups: [
        {
          range: String,
          percent: Number,
        },
      ],
    },
    portfolio: [
      {
        url: { type: String, required: true },
        type: { type: String, enum: ["image", "video"], default: "image" },
        caption: String,
        portfolioType : {
          type: String, 
          required: true,
          enum : ["collaboration", "post", "video"]
        },
        title: String,
        contentCategory: {
          type: String,
          enum: [
            "fashion",
            "lifestyle",
            "tech",
            "food",
            "travel",
            "fitness",
            "beauty",
            "gaming",
            "education",
            "entertainment",
            "business",
            "health",
            "sports",
            "music",
            "art",
            "other",
          ],
        },
        contentStyle: {
          type: String,
          enum: [
            "casual",
            "professional",
            "creative",
            "minimalist",
            "vibrant",
            "cinematic",
            "documentary",
            "tutorial",
            "vlog",
            "aesthetic",
            "edgy",
            "elegant",
            "fun",
            "other",
          ],
        },
        shortBio: String,
        collaborationInfo: {
          brandName: String,
          brandUrl: String,
          description: String,
        },
        collabType: {
          type: String,
          enum: [
            "product-launch",
            "sponsored-content",
            "brand-collaboration",
            "testimonial",
            "product-review",
            "tutorial",
            "campaign",
            "partnership",
            "none",
            "other",
          ],
        },
        visibility: {
          type: String,
          enum: ["public", "private"],
          default: "public",
        },
      },
    ],
    shoutout: {
      price: { type: Number, default: 0 },
      deliveryDays: { type: Number, default: 0 },
      isEnabled: { type: Boolean, default: false },
      voiceMinPrice: { type: Number, default: 0, min: 0 },
      videoMinPrice: { type: Number, default: 0, min: 0 },
      textMinPrice: { type: Number, default: 0, min: 0 },
    },
    birthdayWishesEnabled: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false, index: true },
    earnings: {
      total: { type: Number, default: 0 },
      pending: { type: Number, default: 0 },
      available: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ["approved", "rejected", "suspended", "pending"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

// helpful lookup to ensure user roles contain influencer
InfluencerSchema.index({ userId: 1 }, { unique: true });
InfluencerSchema.index({ "platforms.instagram.handle": 1 }, { sparse: true });
InfluencerSchema.index({ niches: 1 });

// Notify the user when an admin changes this profile's status (approved / rejected / …).
InfluencerSchema.plugin(profileStatusNotifier(UserRole.INFLUENCER));

const Influencer = mongoose.model<IInfluencer>("Influencer", InfluencerSchema);
export default Influencer;
