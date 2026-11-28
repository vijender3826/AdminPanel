import mongoose, { Document, Schema } from "mongoose";

export type PolicyStatus = "ACTIVE" | "INACTIVE";

export interface ITermsAndConditions extends Document {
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

const TermsAndConditionsSchema = new Schema<ITermsAndConditions>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      default: "Terms & Conditions",
    },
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

TermsAndConditionsSchema.pre("save", function (this: any, next) {
  if (this.status) {
    this.isActive = this.status === "ACTIVE";
  } else {
    this.status = this.isActive ? "ACTIVE" : "INACTIVE";
  }
  next();
});

const TermsAndConditions = mongoose.model<ITermsAndConditions>(
  "TermsAndConditions",
  TermsAndConditionsSchema
);

export default TermsAndConditions;
