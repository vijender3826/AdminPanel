import mongoose, { Document, Schema } from "mongoose";

export type PolicyStatus = "ACTIVE" | "INACTIVE";

export interface IRefundPolicy extends Document {
  title: string;
  image?: string;
  content: string;
  cancellationContent?: string;
  status: PolicyStatus;
  isActive: boolean;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const RefundPolicySchema = new Schema<IRefundPolicy>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      default: "Refund & Cancellation",
    },
    image: { type: String, trim: true },
    content: { type: String, required: true },
    cancellationContent: { type: String },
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

RefundPolicySchema.pre("save", function (this: any, next) {
  if (this.status) {
    this.isActive = this.status === "ACTIVE";
  } else {
    this.status = this.isActive ? "ACTIVE" : "INACTIVE";
  }
  next();
});

const RefundPolicy = mongoose.model<IRefundPolicy>(
  "RefundPolicy",
  RefundPolicySchema
);

export default RefundPolicy;
