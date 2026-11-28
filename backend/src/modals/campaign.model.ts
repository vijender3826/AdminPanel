import mongoose, { Schema, Document, model } from "mongoose";

export type AudienceScope = "pan_india" | "state" | "city";
export type CampaignType = "paid" | "barter" | "hybrid" | "project_based";
export type CampaignStatus =
  | "draft"
  | "pending"
  | "active"
  | "completed"
  | "cancelled"
  | "refunded";

export type Platform =
  | "snapchat"
  | "instagram"
  | "youtube"
  | "linkedin"
  | "twitter";
export type Visibility = "public" | "private" | "restricted";
export type CampaignTargetUser = "influencer" | "videographer";
export type DirectMessage = "allowed" | "notallowed";
export type UserRole =
  | "brand"
  | "videographer"
  | "influencer"
  | "user"
  | "admin";
export type BudgetType =
  | "fixed"
  | "per_post"
  | "per_video"
  | "negotiable"
  | "range";

// Videographer experience levels
export type VideographerExperience = "fresher" | "mid_level" | "senior";

// Shoot location types for videographer
export type ShootLocation = "onsite" | "remote" | "studio";

// Video delivery types after production
export type DeliveredVideoType = "raw" | "edited" | "ai_generated";

// Gender options (common for both influencer and videographer)
export type Gender = "male" | "female" | "any";

// ==================== PRODUCT INTERFACE ====================
/** Product details for the campaign (common for both influencer and videographer) */
export interface IProduct {
  name: string;
  price: number;
  images: string[]; // Array of product image URLs
}

// ==================== BUDGET INTERFACE ====================
/** Budget allocation for individual influencers */
export interface InfluencerBudget {
  influencerId: mongoose.Types.ObjectId;
  budgetAmount: number;
  currency?: string;
}

// ==================== ACCEPTOR INFO INTERFACE ====================
/**
 * Information about the acceptor (influencer or videographer) for a campaign
 * Contains both common fields (applicable to both) and role-specific fields
 */
export interface AcceptorInfo {
  // ========== BASIC ACCEPTOR INFORMATION ==========
  acceptorId?: mongoose.Types.ObjectId; // Optional - populated when acceptor joins
  acceptorRole?: UserRole; // Optional - populated when acceptor joins
  acceptorName?: string;
  acceptorProfileImage?: string;
  invitationType?: "invited" | "applied";
  acceptanceStatus?: "pending" | "accepted" | "rejected" | "completed";
  acceptedAt?: Date;
  appliedAt?: Date;
}

export interface ICampaign extends Document {
  // ========== CORE CAMPAIGN INFORMATION ==========
  name: string;
  description?: string;

  // ========== PRODUCT INFORMATION (what acceptors will create content about) ==========
  /** Product details - the brand's product that acceptors will create content for */
  product?: IProduct;
  /** Cover/banner image for the campaign */
  coverImage?: string;
  /** Target gender for the acceptor (brand's requirement) */
  gender?: Gender;

  // ========== VIDEOGRAPHER REQUIREMENTS (brand's specification) ==========
  /** Videographer experience level needed (fresher, mid-level, or senior) */
  videographerExperience?: VideographerExperience;
  /** Type of projects brand wants videographer to work on */
  projectType?: string;
  /** Preferred shoot location */
  shootLocation?: ShootLocation;
  /** Number of shoot days required */
  noOfShootDays?: number;
  /** Delivered video format requirement */
  deliveredVideoType?: DeliveredVideoType;

  // ========== INFLUENCER REQUIREMENTS (brand's specification) ==========
  /** Content category/niche brand is looking for */
  influencerCategory?: string;

  // ========== CREATOR & ACCEPTOR INFORMATION ==========
  /** Brand/Creator ID extracted from JWT token - no need to send in request body */
  creatorId: mongoose.Types.ObjectId;
  acceptors?: AcceptorInfo[];
  maxAcceptors: number; // Maximum number of acceptors allowed for this campaign

  // ========== CAMPAIGN TARGET & TYPE ==========
  // campaignCategoryId?: mongoose.Types.ObjectId;
  campaignCategoryId?: string; // for testing now we're using string instead of ObjectId after we'll use id
  targetUser: CampaignTargetUser; // Either 'influencer' or 'videographer'
  campaignType: CampaignType; // paid, barter, hybrid, or project_based

  // ========== TIMELINE ==========
  startDate: Date;
  endDate: Date;
  deadlineDate?: Date;

  // ========== AUDIENCE & LOCATION ==========
  audienceScope: AudienceScope; // Geographic scope: pan_india, state, or city
  audienceLocations?: string[];
  interests: string[];
  followerRange: string;
  locationPreferences?: string[];

  // ========== BUDGET & PAYMENT ==========
  /** Per acceptor amount - individual payment to each acceptor */
  perAcceptorAmount?: number;
  /** Total budget for the campaign (perAcceptorAmount * maxAcceptors) */
  budget: number;
  budgetType?: BudgetType;
  influencerBudgets?: InfluencerBudget[];
  paymentDetails?: {
    amount?: number;
    currency?: string;
    status?: "unpaid" | "pending" | "paid" | "refunded";
    method?: string;
    transactionId?: string;
    notes?: string;
    gstPercentage?: number;
    gstAmount?: number;
    breakdown?: {
      baseAmount?: number;
      platformFee?: number;
      gstPercentage?: number;
      gstAmount?: number;
      tax?: number;
      totalAmount?: number;
      coinDiscountAmount?: number;
    };
  };

  // ========== COMMISSION & BUDGET PAYMENT TRACKING ==========
  /** Commission (platform fee) payment status */
  commissionPaymentStatus: "pending" | "paid";
  commissionPaymentPaidAt?: Date;

  /** Budget payment status - triggered when first acceptor is accepted */
  budgetPaymentStatus: "pending" | "paid";
  budgetPaymentPaidAt?: Date;
  budgetPaymentTriggeredAt?: Date;
  budgetPaymentPending?: boolean;

  // ========== DELIVERABLES & REQUIREMENTS ==========
  deliverables?: {
    reelsCount?: number;
    storiesCount?: number;
    postsCount?: number;
    videosCount?: number;
  };

  /** Type of deliverable (e.g., Reel, Post, Video, etc.) */
  deliverableType?: string;
  /** Duration of the delivered video/content */
  deliveredVideoDuration?: string;

  // ========== PLATFORMS & VISIBILITY ==========
  platforms?: Platform[];
  visibility?: Visibility;

  // ========== APPLICATIONS & ACCEPTORS TRACKING ==========
  totalAcceptorsCount?: number; // Total number of applications/invitations received
  approvedAcceptorsCount?: number; // Number of approved/accepted applications
  approvedAcceptors?: AcceptorInfo[]; // Array of approved applications/invitations (from acceptors array)

  // ========== CONTENT DELIVERY & APPROVAL TRACKING ==========
  contentApprovedAcceptors?: mongoose.Types.ObjectId[]; // List of acceptors who had content approved
  finalApprovedAt?: Date; // When creator did final approval
  finalApprovalNotes?: string; // Final approval notes

  // ========== VIDEO-SPECIFIC FIELDS ==========
  videoCategoryId?: mongoose.Types.ObjectId[];
  videoDuration?: string;
  conceptBrief?: string;

  // ========== COMMUNICATION ==========
  directMessage?: DirectMessage;

  // ========== STATUS & TIMESTAMPS ==========
  status: CampaignStatus;
  createdAt: Date;
  updatedAt: Date;
}

const CampaignSchema = new Schema<ICampaign>(
  {
    // ========== CORE CAMPAIGN INFORMATION ==========
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },

    // ========== PRODUCT INFORMATION (brand's product - acceptors will create content about this) ==========
    /** Product details - the brand's product that acceptors will make videos/content about */
    product: {
      name: { type: String, trim: true },
      price: { type: Number },
      images: [{ type: String }], // Array of product image URLs
      description: { type: String, trim: true },
    },

    /** Cover/banner image for the campaign (brand's campaign image) */
    coverImage: { type: String, trim: true },

    /** Target gender for acceptor (brand's requirement: male, female, any, etc.) */
    gender: {
      type: String,
      enum: ["male", "female", "any", "prefer_not_to_say"],
      description: "Target gender for the videographer or influencer",
    },

    // ========== VIDEOGRAPHER REQUIREMENTS (brand's specification) ==========
    /** Videographer experience level needed (fresher, mid-level, or senior) */
    videographerExperience: {
      type: String,
      enum: ["fresher", "mid_level", "senior"],
      description: "Required experience level for videographer",
    },

    /** Type of projects brand wants videographer to work on */
    projectType: {
      type: String,
      trim: true,
      description:
        "Type of projects (commercials, shorts, documentaries, etc.)",
    },

    /** Preferred shoot location */
    shootLocation: {
      type: String,
      enum: ["onsite", "remote", "studio"],
      description: "Where the shoot should happen",
    },

    /** Number of shoot days required */
    noOfShootDays: {
      type: Number,
      min: 1,
      description: "Number of shoot days required",
    },

    /** Delivered video format requirement */
    deliveredVideoType: {
      type: String,
      enum: ["raw", "edited", "ai_generated"],
      description: "Format of video deliverables",
    },

    // ========== INFLUENCER REQUIREMENTS (brand's specification) ==========
    /** Content category/niche brand is looking for */
    influencerCategory: {
      type: String,
      trim: true,
      description:
        "Content category/niche (fashion, lifestyle, tech, beauty, etc.)",
    },

    // ========== CREATOR & ACCEPTOR INFORMATION ==========
    /** Brand/Creator ID extracted from JWT token - populated by middleware */
    creatorId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
    /** Array of acceptors (initial empty, populated when acceptors join) */
    acceptors: [
      {
        // ========== BASIC ACCEPTOR INFORMATION ==========
        /** Acceptor ID - optional when first created, populated when someone accepts */
        acceptorId: { type: Schema.Types.ObjectId },
        /** Acceptor role - optional when first created, populated when someone accepts */
        acceptorRole: {
          type: String,
          enum: ["brand", "videographer", "influencer", "user", "admin"],
        },
        acceptorName: { type: String },
        acceptorProfileImage: { type: String },
        invitationType: {
          type: String,
          enum: ["invited", "applied"],
          default: "invited",
        },
        acceptanceStatus: {
          type: String,
          enum: ["pending", "accepted", "rejected", "completed"],
          default: "pending",
        },
        acceptedAt: { type: Date },
        appliedAt: { type: Date },
      },
    ],
    maxAcceptors: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },

    // ========== CAMPAIGN TARGET & TYPE ==========
    // campaignCategoryId: { type: Schema.Types.ObjectId, ref: "CampaignCategory" },
    campaignCategoryId: { type: String },
    targetUser: {
      type: String,
      enum: ["influencer", "videographer", "brand", "user"],
      required: true,
      description:
        "Type of acceptor(s) - either 'influencer' or 'videographer'",
    },
    campaignType: {
      type: String,
      enum: ["paid", "barter", "hybrid", "project_based"],
      required: true,
      description:
        "Campaign type: paid collaboration, barter/free, hybrid, or project-based",
    },

    // ========== TIMELINE ==========
    startDate: {
      type: Date,
      required: true,
      description: "Campaign start date",
    },
    endDate: { type: Date, required: true, description: "Campaign end date" },
    deadlineDate: {
      type: Date,
      description: "Deadline for submissions/deliverables",
    },

    // ========== AUDIENCE & LOCATION ==========
    audienceScope: {
      type: String,
      enum: ["pan_india", "state", "city"],
      default: "pan_india",
      description: "Geographic scope of the audience",
    },
    audienceLocations: [
      { type: String, description: "Specific locations if scope is limited" },
    ],
    interests: [{ type: String, description: "Target audience interests" }],
    followerRange: {
      type: String,
      description: "Follower count range for influencers",
    },
    locationPreferences: [
      { type: String, description: "Preferred shooting locations" },
    ],

    // ========== BUDGET & PAYMENT ==========
    /** Per acceptor amount - individual payment to each acceptor */
    perAcceptorAmount: {
      type: Number,
      description: "Amount to be paid to each acceptor",
    },
    /** Total campaign budget (perAcceptorAmount * maxAcceptors) */
    budget: { type: Number, default: 0, description: "Total campaign budget" },
    budgetType: {
      type: String,
      enum: ["fixed", "per_post", "per_video", "negotiable", "range"],
      description: "How the budget is structured",
    },
    influencerBudgets: [
      {
        influencerId: { type: Schema.Types.ObjectId, ref: "Influencer" },
        budgetAmount: { type: Number, default: 0 },
        currency: { type: String, default: "INR" },
      },
    ],
    paymentDetails: {
      amount: { type: Number },
      currency: { type: String, default: "INR" },
      status: {
        type: String,
        enum: ["unpaid", "pending", "paid", "refunded"],
        default: "unpaid",
      },
      method: { type: String },
      transactionId: { type: String },
      notes: { type: String },
      gstPercentage: { type: Number, min: 0, max: 100 },
      gstAmount: { type: Number, min: 0 },
      breakdown: {
        baseAmount: { type: Number },
        platformFee: { type: Number },
        gstPercentage: { type: Number, min: 0, max: 100 },
        gstAmount: { type: Number, min: 0 },
        tax: { type: Number, min: 0 },
        totalAmount: { type: Number, min: 0 },
        coinDiscountAmount: { type: Number, min: 0 },
      },
    },

    // ========== COMMISSION & BUDGET PAYMENT TRACKING ==========
    /** Commission (platform fee) payment status */
    commissionPaymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
      description: "Platform fee (admin commission) payment status",
    },
    commissionPaymentPaidAt: {
      type: Date,
      description: "When commission payment was completed",
    },

    /** Budget payment status - triggered when first acceptor is accepted */
    budgetPaymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
      description: "Campaign budget payment status",
    },
    budgetPaymentPaidAt: {
      type: Date,
      description: "When campaign budget payment was completed",
    },
    budgetPaymentTriggeredAt: {
      type: Date,
      description: "When budget payment order was created (when first acceptor was accepted)",
    },
    budgetPaymentPending: {
      type: Boolean,
      default: true,
      description: "Whether budget payment is still pending (used to prevent asking multiple times)",
    },

    // ========== DELIVERABLES & REQUIREMENTS ==========
    deliverables: {
      reelsCount: {
        type: Number,
        default: 0,
        description: "Number of reels to deliver",
      },
      storiesCount: {
        type: Number,
        default: 0,
        description: "Number of stories to deliver",
      },
      postsCount: {
        type: Number,
        default: 0,
        description: "Number of posts to deliver",
      },
      videosCount: {
        type: Number,
        default: 0,
        description: "Number of videos to deliver",
      },
    },
    /** Type of deliverable (e.g., Reel, Post, Video, Raw Footage, Edited Video, etc.) */
    deliverableType: {
      type: String,
      trim: true,
      description: "Type of deliverable",
    },
    /** Duration of the delivered video/content (e.g., 15-30 sec, 30-60 sec, 1-3 min, etc.) */
    deliveredVideoDuration: {
      type: String,
      trim: true,
      description: "Duration of the delivered video/content",
    },

    // ========== PLATFORMS & VISIBILITY ==========
    platforms: [
      {
        type: String,
        enum: ["snapchat", "instagram", "youtube", "linkedin", "twitter"],
        description: "Platforms where content will be posted",
      },
    ],
    visibility: {
      type: String,
      enum: ["public", "private", "restricted"],
      default: "public",
      description: "Campaign visibility",
    },

    // ========== APPLICATIONS & ACCEPTORS TRACKING ==========
    // Note: These are computed/denormalized from acceptors array for easier querying
    totalAcceptorsCount: {
      type: Number,
      default: 0,
      description: "Total number of applications/invitations received",
    },
    approvedAcceptorsCount: {
      type: Number,
      default: 0,
      description: "Number of approved/accepted applications",
    },

    // ========== CONTENT DELIVERY & APPROVAL TRACKING ==========
    contentApprovedAcceptors: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        description: "List of acceptors who had content approved",
      },
    ],
    finalApprovedAt: {
      type: Date,
      description: "When creator did final approval and payment distribution",
    },
    finalApprovalNotes: {
      type: String,
      trim: true,
      description: "Creator's final approval notes",
    },

    // ========== VIDEO-SPECIFIC FIELDS ==========
    videoCategoryId: [{ type: Schema.Types.ObjectId, ref: "VideoCategory" }],
    videoDuration: {
      type: String,
      trim: true,
      description: "Required video duration",
    },
    conceptBrief: {
      type: String,
      trim: true,
      description: "Video concept brief/description",
    },

    // ========== COMMUNICATION ==========
    directMessage: {
      type: String,
      enum: ["allowed", "notallowed"],
      default: "notallowed",
      description: "Whether direct messaging is allowed between parties",
    },

    // ========== STATUS & TIMESTAMPS ==========
    status: {
      type: String,
      enum: ["draft", "pending", "active", "completed", "cancelled"],
      default: "pending",
      description: "Current campaign status",
    },
  },
  { timestamps: true },
);

// ========== INDEXES ==========
// Index for faster queries

CampaignSchema.index({ targetUser: 1 });
CampaignSchema.index({ createdAt: -1 });

export const Campaign =
  mongoose.models.Campaign || model<ICampaign>("Campaign", CampaignSchema);
