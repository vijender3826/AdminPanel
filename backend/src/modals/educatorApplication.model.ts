import mongoose, { Schema, Document, model } from "mongoose";

export type EducatorStatus = "pending" | "approved" | "rejected";
export type CreativeDirectorStatus = "pending" | "approved" | "rejected";

export interface IEducatorApplication extends Document {
  user: mongoose.Types.ObjectId;
  fullName: string;
  organization?: string;
  specialization: string;
  bio?: string;
  qualifications?: string;
  experience?: string;
  idProofUrl?: string;
  certificates?: string[];
  status: EducatorStatus;
  isCreativeDirector: boolean;
  directorStatus: CreativeDirectorStatus;
  createdAt: Date;
  updatedAt: Date;
}

const EducatorApplicationSchema = new Schema<IEducatorApplication>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    fullName: { type: String, required: true },
    organization: { type: String },
    specialization: { type: String, required: true },
    bio: { type: String },
    qualifications: { type: String },
    experience: { type: String },
    idProofUrl: { type: String },
    certificates: [{ type: String }],
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    isCreativeDirector: { type: Boolean, default: false },
    directorStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export const EducatorApplication =
  mongoose.models.EducatorApplication ||
  model<IEducatorApplication>("EducatorApplication", EducatorApplicationSchema);
