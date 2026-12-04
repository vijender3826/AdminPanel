import { UserRole } from "./user.model";
import { profileStatusNotifier } from "./plugins/profileStatusNotifier";
import mongoose, { Document, Schema } from "mongoose";

export interface IBrand extends Document {
  userId: Schema.Types.ObjectId;
  companyName: string;
  logo?: string;
  website?: string;
  industry?: Schema.Types.ObjectId;
  companyBio?: string;
  gstin?: string;
  pan?: string;
  msme?: string;
  registrationDoc?: string;
  gstDocument?: string;
  panDocument?: string;
  msmeDocument?: string;
  incorporationCertificate?: string;
  businessLicense?: string;
  city?: string;
  state?: string;
  country?: string;
  status: "pending" | "approved" | "rejected";
}

const BrandSchema = new Schema<IBrand>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      unique: true,
    },
    companyName: { type: String, required: true, trim: true },
    logo: String,
    website: String,
    industry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Industry",
      index: true,
    },
    companyBio: String,
    gstin: { type: String, index: true, sparse: true },
    pan: { type: String, index: true, sparse: true },
    msme: { type: String, index: true, sparse: true },
    registrationDoc: String,
    gstDocument: String,
    panDocument: String,
    msmeDocument: String,
    incorporationCertificate: String,
    businessLicense: String,
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

// Notify the user when an admin changes this profile's status (approved / rejected / …).
BrandSchema.plugin(profileStatusNotifier(UserRole.BRAND));

const Brand = mongoose.model<IBrand>("Brand", BrandSchema);
export default Brand;
