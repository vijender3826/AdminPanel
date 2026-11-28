import mongoose, { Document, Schema } from "mongoose";

export type PolicyStatus = "ACTIVE" | "INACTIVE";

export interface IPrivacyPolicy extends Document {
  title: string;
  image?: string;
  content: string;
  status: PolicyStatus;
  isActive: boolean;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const PrivacyPolicySchema = new Schema<IPrivacyPolicy>(
  {
    title: { type: String, required: true, trim: true, default: "Privacy Policy" },
    image: { type: String, trim: true },
    content: { type: String, required: true },
    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
      index: true,
    },
    isActive: { type: Boolean, default: true, index: true },
    seo: {
      metaTitle: { type: String, trim: true },
      metaDescription: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

PrivacyPolicySchema.pre("save", function (this: any, next) {
  if (this.status) {
    this.isActive = this.status === "ACTIVE";
  } else {
    this.status = this.isActive ? "ACTIVE" : "INACTIVE";
  }
  next();
});

const PrivacyPolicy = mongoose.model<IPrivacyPolicy>(
  "PrivacyPolicy",
  PrivacyPolicySchema
);

export default PrivacyPolicy;
