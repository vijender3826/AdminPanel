import mongoose, { Document, Schema, Types } from "mongoose";

/* ------------------- Interface ------------------- */
export interface IUserAddress extends Document {
  name: string;
  phone?: string;
  address: string;
  pincode?: string;
  user: Types.ObjectId;
  city: Types.ObjectId;
  state: Types.ObjectId;
  country: Types.ObjectId;
  type: "billing" | "shipping" | "pickup";

  // Defaults
  isDefaultPickup: boolean;
  isDefaultBilling: boolean;
  isDefaultShipping: boolean;

  // Shiprocket / Shipping
  shiprocketAddressId?: string; // Shiprocket system address ID
  deliveryInstructions?: string;
  isVerifiedForShipping?: boolean; // Whether validated by Shiprocket
  coordinates?: { latitude: number; longitude: number };

  createdAt: Date;
  updatedAt: Date;
}

/* ------------------- Schema ------------------- */
const UserAddressSchema = new Schema<IUserAddress>(
  {
    phone: { type: String },
    pincode: { type: String },
    name: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: Schema.Types.ObjectId, ref: "City", required: true },
    state: { type: Schema.Types.ObjectId, ref: "State", required: true },
    country: { type: Schema.Types.ObjectId, ref: "Country", required: true },
    user: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId
    },
    type: {
      type: String,
      required: true,
      enum: ["billing", "shipping", "pickup"],
    },

    // Default flags
    isDefaultPickup: { type: Boolean, default: false, index: true },
    isDefaultBilling: { type: Boolean, default: false, index: true },
    isDefaultShipping: { type: Boolean, default: false, index: true },

    // Shiprocket fields
    shiprocketAddressId: { type: String },
    deliveryInstructions: { type: String },
    isVerifiedForShipping: { type: Boolean, default: false },
    coordinates: {
      latitude: { type: Number },
      longitude: { type: Number },
    },
  },
  { timestamps: true }
);

/* ------------------- Indexes ------------------- */
UserAddressSchema.index({ user: 1, isDefaultShipping: 1 });
UserAddressSchema.index({ user: 1, isDefaultBilling: 1 });
UserAddressSchema.index({ user: 1, isDefaultPickup: 1 });

/* ------------------- Export ------------------- */
export const UserAddress = mongoose.model<IUserAddress>(
  "UserAddress",
  UserAddressSchema
);
