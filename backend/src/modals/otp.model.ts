import mongoose, { Document, Schema } from "mongoose";
import { UserRole } from "./user.model";

export interface IOtp extends Document {
  otp: string;
  mobile?: string;
  email?: string;
  expiresAt: Date;
  verified: boolean;
  role?: UserRole;
}

const otpSchema = new Schema<IOtp>(
  {
    otp: { type: String, required: true },
    mobile: { type: String, index: true, sparse: true },
    email: { type: String, index: true, sparse: true },
    expiresAt: { type: Date, required: true },
    verified: { type: Boolean, default: false },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.GENERAL_USER,
    },
  },
  { timestamps: true }
);

// TTL index to auto-delete documents 5 minutes after the 'expiresAt' time
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 300 });

const Otp = mongoose.model<IOtp>("Otp", otpSchema);
export default Otp;
