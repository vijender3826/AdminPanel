import mongoose, { Schema, Document } from "mongoose";

export type ShippingStatus =
  | "created"
  | "label_generated"
  | "in_transit"
  | "delivered"
  | "cancelled"
  | "failed";

export interface IShipping extends Document {
  assignment: Schema.Types.ObjectId;
  campaign?: Schema.Types.ObjectId;
  influencer?: Schema.Types.ObjectId;
  provider?: "shiprocket" | "manual";
  awb?: string;
  trackingId?: string;
  status: ShippingStatus;
  labelUrl?: string;
  manifestUrl?: string;
  orderMeta?: Record<string, any>;
  address?: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
}

const ShippingSchema = new Schema<IShipping>(
  {
    assignment: {
      type: Schema.Types.ObjectId,
      ref: "CampaignAssignment",
      required: true,
      index: true,
    },
    campaign: { type: Schema.Types.ObjectId, ref: "Campaign", index: true },
    influencer: { type: Schema.Types.ObjectId, ref: "Influencer", index: true },
    provider: {
      type: String,
      enum: ["shiprocket", "manual"],
      default: "manual",
    },
    awb: { type: String },
    trackingId: { type: String },
    status: {
      type: String,
      enum: [
        "created",
        "label_generated",
        "in_transit",
        "delivered",
        "cancelled",
        "failed",
      ],
      default: "created",
      index: true,
    },
    labelUrl: { type: String },
    manifestUrl: { type: String },
    orderMeta: { type: Schema.Types.Mixed },
    address: {
      name: String,
      phone: String,
      address: String,
      city: String,
      state: String,
      pincode: String,
    },
  },
  { timestamps: true }
);

const Shipping =
  mongoose.models.Shipping ||
  mongoose.model<IShipping>("Shipping", ShippingSchema);

export default Shipping;
