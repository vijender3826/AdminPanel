import mongoose, { Document, Schema } from "mongoose";

export type KycOwnerType = "brand" | "influencer" | "educator";

export interface IKyc extends Document {
  userId: Schema.Types.ObjectId;
  ownerType: KycOwnerType;
  documents: {
    type: string;
    url: string;
    verified?: boolean;
  }[];
  status: "pending" | "approved" | "rejected";
  remarks?: string;
}

const KycSchema = new Schema<IKyc>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    ownerType: {
      type: String,
      enum: ["brand", "influencer", "educator"],
      required: true,
      index: true,
    },
    documents: [
      {
        type: { type: String, required: true },
        url: { type: String, required: true },
        verified: { type: Boolean, default: false },
      },
    ],
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    remarks: String,
  },
  { timestamps: true }
);

const Kyc = mongoose.model<IKyc>("Kyc", KycSchema);
export default Kyc;
