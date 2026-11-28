import mongoose, { Document, Schema } from "mongoose";

export interface IEducator extends Document {
  userId: Schema.Types.ObjectId;
  specialization?: string;
  bio?: string;
  qualifications?: string[];
  certificates?: string[];
  experienceYears?: number;
  status: "pending" | "approved" | "rejected";
  rating?: number;
}

const EducatorSchema = new Schema<IEducator>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    specialization: { type: String, index: true },
    bio: String,
    qualifications: { type: [String], default: [] },
    certificates: { type: [String], default: [] },
    experienceYears: { type: Number, min: 0 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
      index: true,
    },
    rating: { type: Number, min: 0, max: 5 },
  },
  { timestamps: true }
);

const Educator = mongoose.model<IEducator>("Educator", EducatorSchema);
export default Educator;
