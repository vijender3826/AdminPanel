import mongoose, { Schema, Document, model } from "mongoose";

export type AssignmentStatus =
  | "pending" // use - when assignment is created by not accepted by creator 
  | "accepted" // use - when creator accepts the assignment
  | "declined" // use - when creator declines the assignment
  | "delivered" // use - when acceptor marks the assignment as delivered (content delivery)
  | "approved" // use - final approval after content approval
  | "rejected" // use - final rejection after content rejection or revision required
  | "paid"; // use - when payment is released after approval

export type UserRole = "brand" | "videographer" | "influencer" | "user" | "admin";

export interface ICampaignAssignment extends Document {
  campaign: mongoose.Types.ObjectId;
  // New unified structure
  acceptorId: mongoose.Types.ObjectId;
  acceptorRole: UserRole;
  // Legacy fields for backward compatibility
  assigneeType?: "influencer" | "videographer";
  influencer?: mongoose.Types.ObjectId;
  videographer?: mongoose.Types.ObjectId;
  // Common fields
  deliverables?: any[];
  agreedFee?: number;
  commissionRate?: number;
  escrowReleased?: boolean;
  status?: AssignmentStatus;
  reviewNotes?: string;
  submission?: {
    files?: string[];
    links?: string[];
    type?: "raw" | "edited" | "other";
    notes?: string;
    status?: "pending" | "approved" | "revision_required";
    submittedAt?: Date;
    reviewedAt?: Date;
    reviewerNote?: string;
  };
  submissionStatus?: string;
  reviewStatus?: string;
  submittedAt?: Date;
  reviewedAt?: Date;

  // Chat-based content delivery tracking
  contentDeliveredAt?: Date;
  contentApprovedAt?: Date;
  contentApprovedBy?: mongoose.Types.ObjectId;
  contentApprovalNotes?: string;

  // Approval flags
  acceptorApproval?: "pending" | "approved";
  creatorApproval?: "pending" | "approved";

  createdAt: Date;
  updatedAt: Date;
}

const CampaignAssignmentSchema = new Schema<ICampaignAssignment>(
  {
    campaign: { type: Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
    // New unified structure
    acceptorId: { type: Schema.Types.ObjectId, required: true, index: true },
    acceptorRole: {
      type: String,
      enum: ["brand", "videographer", "influencer", "user", "admin"],
      required: true,
    },
    // Legacy fields for backward compatibility
    assigneeType: {
      type: String,
      enum: ["influencer", "videographer"],
      index: true,
    },
    influencer: { type: Schema.Types.ObjectId, ref: "Influencer" },
    videographer: { type: Schema.Types.ObjectId, ref: "Videographer" },
    deliverables: [{ type: Schema.Types.Mixed }],
    agreedFee: { type: Number },
    commissionRate: { type: Number },
    escrowReleased: { type: Boolean, default: false },
    reviewNotes: { type: String },
    status: {
      type: String,
      enum: [
        "invited",
        "accepted",
        "declined",
        "in_progress",
        "submitted",
        "delivered",
        "content_approved",
        "content_rejected",
        "revision_required",
        "approved",
        "rejected",
        "paid",
      ],
    },
    submission: {
      files: [String],
      links: [String],
      type: { type: String, enum: ["raw", "edited", "other"], default: "raw" },
      notes: String,
      status: {
        type: String,
        enum: ["pending", "approved", "revision_required"],
        default: "pending",
      },
      submittedAt: Date,
      reviewedAt: Date,
      reviewerNote: String,
    },
    submissionStatus: { type: String },
    reviewStatus: { type: String },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },

    // Chat-based content delivery tracking
    contentDeliveredAt: {
      type: Date,
      description: "When acceptor marked content as delivered",
    },
    contentApprovedAt: {
      type: Date,
      description: "When creator approved the delivered content",
    },
    contentApprovedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      description: "Creator who approved the content",
    },
    contentApprovalNotes: {
      type: String,
      description: "Creator's approval notes/feedback",
    },
    // Approval flags
    acceptorApproval: {
      type: String,
      enum: ["pending", "approved"],
      default: "pending",
      description: "Acceptor (influencer/videographer) approval flag",
    },
    creatorApproval: {
      type: String,
      enum: ["pending", "approved"],
      default: "pending",
      description: "Creator (brand) approval flag",
    },
  },
  { timestamps: true }
);

export const CampaignAssignment =
  mongoose.models.CampaignAssignment ||
  model<ICampaignAssignment>("CampaignAssignment", CampaignAssignmentSchema);
