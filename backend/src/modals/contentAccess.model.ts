import mongoose, { Document, Schema, model } from "mongoose";

export type ContentResourceType =
  | "profile"
  | "photo"
  | "video"
  | "document"
  | "course"
  | "resume";

export type ContentUnlockMethod = "wallet";

export interface IContentAccess extends Document {
  user: mongoose.Types.ObjectId;
  resourceType: ContentResourceType;
  resourceId: mongoose.Types.ObjectId;
  unlockMethod: ContentUnlockMethod;
  costCoins: number;
  expiresAt?: Date | null;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const ContentAccessSchema = new Schema<IContentAccess>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    resourceType: {
      type: String,
      enum: ["profile", "photo", "video", "document", "course", "resume"],
      required: true,
      index: true,
    },
    resourceId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    unlockMethod: {
      type: String,
      enum: ["wallet"],
      default: "wallet",
    },
    costCoins: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

ContentAccessSchema.index(
  {
    user: 1,
    resourceType: 1,
    resourceId: 1,
  },
  {
    unique: true,
  }
);

export const ContentAccess =
  mongoose.models.ContentAccess ||
  model<IContentAccess>("ContentAccess", ContentAccessSchema);
