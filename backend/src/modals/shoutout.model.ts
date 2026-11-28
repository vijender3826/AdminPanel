import mongoose, { Document, Schema } from "mongoose";
import { UserRole } from "./user.model";

// ==================== ENUMS & TYPES ====================
/** Shoutout status lifecycle */
export type ShoutoutStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "recording"
  | "completed"
  | "cancelled"
  | "refunded"
  | "payment_pending"
  | "revision_requested"
  | "expired";

/** Payment status for shoutout */
export type ShoutoutPaymentStatus = "pending" | "paid" | "refunded";

/** Type of shoutout: celebrity (specific user) or general (open applications) */
export type ShoutoutType = "celebrity" | "general";

/** Shoutout mode: wishes or event */
export type ShoutoutMode = "wishes" | "event";

/** Tone options for wishes shoutout */
export type ToneOrStyle =
  | "funny"
  | "casual"
  | "formal"
  | "emotional"
  | "professional"
  | "inspirational"
  | "heartfelt"
  | "dramatic"
  | "friendly"
  | "playful";

/** Creator role: can be brand, user, influencer, or videographer */
export type CreatorRole = "brand" | "user" | "influencer" | "videographer";

/** Target user type: who can accept this shoutout */
export type TargetUserType = "videographer" | "influencer" | "brand";

/** Application status for shoutout */
export type ApplicationStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "completed";

/** Application type: invited or applied */
export type ApplicationType = "invited" | "applied";

// ==================== APPLICATION INTERFACE ====================
/**
 * ShoutoutApplication: Tracks applications/invitations for a shoutout
 * Manages the acceptance workflow and video submissions
 */
export interface IShoutoutApplication extends Document {
  // ========== BASIC INFO ==========
  /** Reference to the shoutout */
  shoutoutId: Schema.Types.ObjectId;

  /** Applicant/Acceptor ID - the videographer, influencer, or brand */
  applicantId: Schema.Types.ObjectId;

  /** Applicant role: videographer, influencer, or brand */
  applicantRole: "videographer" | "influencer" | "brand";

  // ========== APPLICATION TRACKING ==========
  /** Type: invited by creator or applied by user */
  applicationType: ApplicationType;

  /** Current status of the application */
  status: ApplicationStatus;

  /** When application was created/invited */
  createdAt?: Date;

  /** When application was accepted by creator or acceptor */
  acceptedAt?: Date;

  /** When applicant rejected the invitation/application */
  rejectedAt?: Date;

  // ========== VIDEO SUBMISSION ==========
  /** Video URL submitted by acceptor */
  videoUrl?: string;

  /** Date when video was submitted */
  submissionDate?: Date;

  /** Revision notes from creator */
  revisionNotes?: string;

  /** Number of revisions requested */
  revisionsCount: number;

  // ========== PAYMENT ==========
  /** Payment status for this application */
  paymentStatus: ShoutoutPaymentStatus;

  updatedAt?: Date;
}

// ==================== SHOUTOUT INTERFACE ====================
/**
 * IShoutout: Main shoutout model
 * Handles both celebrity (specific user invite) and general (open applications) shoutouts
 */
export interface IShoutout extends Document {
  // ========== CREATOR INFO ==========
  /** Creator ID extracted from JWT token - not from request body */
  creatorId: Schema.Types.ObjectId;

  /** Creator role: brand, user, influencer, or videographer */
  creatorRole: CreatorRole;

  // ========== SHOUTOUT TYPE & TARGET ==========
  /** Shoutout type: celebrity (specific user) or general (open applications) */
  shoutoutType: ShoutoutType;

  /** Target user type: videographer, influencer, or brand (determines who can see/apply) */
  targetUserType: TargetUserType;

  // ========== FOR BOTH SHOUTOUT TYPES ==========
  /** Name/title of the shoutout */
  name: string;

  /** Mode: wishes or event (determines required fields) */
  mode: ShoutoutMode;

  /** Main message or description for the shoutout */
  message: string;

  // ========== FOR CELEBRITY SHOUTOUT - SPECIFIC USER INVITE ==========
  /** Specific user ID to invite (for celebrity shoutout) - kept for backward compatibility */
  shoutoutForId?: Schema.Types.ObjectId;

  // ========== FOR GENERAL SHOUTOUT - OPEN APPLICATIONS ==========
  /** Applications/invitations (for general shoutout) */
  applications?: Schema.Types.ObjectId[]; // References to ShoutoutApplication

  // ========== WISHES MODE FIELDS ==========
  /** Occasion type (birthday, anniversary, etc.) - for wishes mode */
  occasion?: string;

  /** Tone preference - for wishes mode */
  tone?: ToneOrStyle;

  /** Array of wish types (e.g., "Happy Birthday", "Congratulations") */
  wishTypes?: string[];

  // ========== EVENT MODE FIELDS ==========
  /** Event type (wedding, corporate, sports, etc.) - for event mode */
  eventType?: string;

  /** Array of event types available for filtering */
  eventTypes?: string[];

  /** Location where event is happening */
  location?: string;

  /** Contact number for event details */
  contactNumber?: string;

  // ========== REFERENCE MEDIA ==========
  /** Reference image URL for the shoutout */
  referenceImage?: string;

  // ========== BUDGET & TIMELINE ==========
  /** Budget allocated for the shoutout */
  budget: number;

  /** Expected delivery date */
  deliveryDate: Date;

  // ========== STATUS & PAYMENT ==========
  /** Current status of the shoutout */
  status: ShoutoutStatus;

  /** Approval status by creator */
  creatorApproval: "pending" | "approved" | "rejected";

  /** Approval status by acceptor */
  acceptorApproval: "pending" | "approved" | "rejected";

  /** Payment status */
  paymentStatus: ShoutoutPaymentStatus;

  /** Payment metadata for the current shoutout checkout */
  paymentDetails?: {
    orderId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    amountPaid?: number;
    amountDueNow?: number;
    baseAmount?: number;
    platformFee?: number;
    gstPercentage?: number;
    gstAmount?: number;
    currency?: string;
    paymentFor?: "platform_fee";
    status?: "created" | "paid" | "failed" | "refunded";
    paidAt?: Date;
    refundedAt?: Date;
    coinDiscountCoins?: number;
    coinDiscountAmount?: number;
    coinDiscountStatus?: "applied" | "refunded" | "none";
  };

  // ========== MANUAL PAYMENT FLOW - COMMISSION & BUDGET ==========
  /** Commission payment status (₹1,000 when creating shoutout) */
  commissionPaymentStatus?: "pending" | "paid" | "refunded";

  /** When commission payment was completed */
  commissionPaymentPaidAt?: Date;

  /** Budget payment status (creator pays acceptor when accepted) */
  budgetPaymentStatus?: "pending" | "paid" | "refunded";

  /** When budget payment was completed */
  budgetPaymentPaidAt?: Date;

  /** Whether budget payment is still pending (used to prevent asking multiple times) */
  budgetPaymentPending?: boolean;

  // ========== TIMESTAMPS ==========
  createdAt?: Date;
  updatedAt?: Date;
}

// ==================== SHOUTOUT APPLICATION SCHEMA ====================
const ShoutoutApplicationSchema = new Schema<IShoutoutApplication>(
  {
    // ========== BASIC INFO ==========
    shoutoutId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shoutout",
      required: true,
      index: true,
    },
    applicantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    applicantRole: {
      type: String,
      enum: ["videographer", "influencer", "brand"],
      required: true,
    },

    // ========== APPLICATION TRACKING ==========
    applicationType: {
      type: String,
      enum: ["invited", "applied"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "completed"],
      default: "pending",
      index: true,
    },
    acceptedAt: {
      type: Date,
    },
    rejectedAt: {
      type: Date,
    },

    // ========== VIDEO SUBMISSION ==========
    videoUrl: {
      type: String,
    },
    submissionDate: {
      type: Date,
    },
    revisionNotes: {
      type: String,
      trim: true,
    },
    revisionsCount: {
      type: Number,
      default: 0,
    },

    // ========== PAYMENT ==========
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "refunded"],
      default: "pending",
    },
  },
  { timestamps: true },
);

// ==================== SHOUTOUT SCHEMA ====================
const ShoutoutSchema = new Schema<IShoutout>(
  {
    // ========== CREATOR INFO ==========
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    creatorRole: {
      type: String,
      enum: ["brand", "user", "influencer", "videographer"],
      required: true,
    },

    // ========== SHOUTOUT TYPE & TARGET ==========
    shoutoutType: {
      type: String,
      enum: ["celebrity", "general"],
      required: true,
      description:
        "celebrity = specific user invite, general = open applications",
    },
    targetUserType: {
      type: String,
      enum: ["videographer", "influencer", "brand"],
      required: true,
      description: "Who can accept this shoutout",
    },

    // ========== BASIC SHOUTOUT INFO ==========
    name: {
      type: String,
      required: true,
      trim: true,
    },
    mode: {
      type: String,
      enum: ["wishes", "event"],
      required: true,
      description: "Type of shoutout: wishes or event",
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },

    // ========== FOR CELEBRITY SHOUTOUT - SPECIFIC USER INVITE ==========
    shoutoutForId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      description:
        "Specific user ID for celebrity shoutout (required if shoutoutType = celebrity)",
    },

    // ========== FOR GENERAL SHOUTOUT - OPEN APPLICATIONS ==========
    applications: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ShoutoutApplication",
        description: "Array of applications (only for general shoutout type)",
      },
    ],

    // ========== WISHES MODE FIELDS ==========
    occasion: {
      type: String,
      trim: true,
      description: "Occasion type for wishes (e.g., birthday, anniversary)",
    },
    tone: {
      type: String,
      enum: [
        "funny",
        "casual",
        "formal",
        "emotional",
        "professional",
        "inspirational",
        "heartfelt",
        "dramatic",
        "playful",
        "friendly",
      ],
      description: "Tone preference for wishes mode",
    },
    wishTypes: [
      {
        type: String,
        trim: true,
        description:
          "Available wish types (e.g., Happy Birthday, Congratulations)",
      },
    ],

    // ========== EVENT MODE FIELDS ==========
    eventType: {
      type: String,
      trim: true,
      description:
        "Event type for event mode (e.g., wedding, corporate, sports)",
    },
    eventTypes: [
      {
        type: String,
        trim: true,
        description: "Array of available event types for filtering",
      },
    ],
    location: {
      type: String,
      trim: true,
      description: "Event location (for event mode)",
    },
    contactNumber: {
      type: String,
      trim: true,
      description: "Contact number for event details (for event mode)",
    },

    // ========== REFERENCE MEDIA ==========
    referenceImage: {
      type: String,
      description: "Reference image URL for the shoutout",
    },

    // ========== BUDGET & TIMELINE ==========
    budget: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryDate: {
      type: Date,
      required: true,
    },

    // ========== STATUS & PAYMENT ==========
    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "rejected",
        "recording",
        "completed",
        "cancelled",
        "payment_pending",
        "revision_requested",
        "expired",
      ],
      default: "pending",
    },
    creatorApproval: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      description: "Approval status by creator"
    },
    acceptorApproval: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      description: "Approval status by acceptor"
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "refunded"],
      default: "pending",
      index: true,
    },
    paymentDetails: {
      type: Schema.Types.Mixed,
      default: {},
    },

    // ========== MANUAL PAYMENT FLOW - COMMISSION & BUDGET ==========
    commissionPaymentStatus: {
      type: String,
      enum: ["pending", "paid", "refunded"],
      default: "pending",
      description: "Creator pays ₹1,000 commission when creating shoutout",
    },
    commissionPaymentPaidAt: {
      type: Date,
      description: "When commission payment was completed",
    },
    budgetPaymentStatus: {
      type: String,
      enum: ["pending", "paid", "refunded"],
      default: "pending",
      description: "Creator pays budget when acceptor accepts the shoutout",
    },
    budgetPaymentPaidAt: {
      type: Date,
      description: "When budget payment was completed",
    },
    budgetPaymentPending: {
      type: Boolean,
      default: true,
      description: "Whether budget payment is still pending (used to prevent asking multiple times)",
    },
  },
  { timestamps: true },
);

// ========== INDEXES ==========
ShoutoutSchema.index({ creatorId: 1 });
ShoutoutSchema.index({ targetUserType: 1 });
ShoutoutSchema.index({ shoutoutType: 1 });
ShoutoutSchema.index({ status: 1 });
ShoutoutSchema.index({ mode: 1 });

ShoutoutApplicationSchema.index(
  { shoutoutId: 1, applicantId: 1 },
  { unique: true },
);

// ==================== MODELS ====================
const ShoutoutApplication =
  mongoose.models.ShoutoutApplication ||
  mongoose.model<IShoutoutApplication>(
    "ShoutoutApplication",
    ShoutoutApplicationSchema,
  );

const Shoutout =
  mongoose.models.Shoutout ||
  mongoose.model<IShoutout>("Shoutout", ShoutoutSchema);

export { Shoutout, ShoutoutApplication };
export default Shoutout;
