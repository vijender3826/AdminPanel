import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config/config";
import mongoose, { Schema, Document } from "mongoose";

/**
 * User keeps shared account + lightweight public profile.
 * Role-specific payloads stay in educator.model.ts, influencer.model.ts, brand models, keyed by userId + roles.
 * Comments below call out which roles primarily rely on a field.
 */

/* ------------------- Enums ------------------- */
export enum UserStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  SUSPENDED = "suspended",
  PENDING_VERIFICATION = "pending_verification",
}

export enum Gender {
  MALE = "male",
  OTHER = "other",
  FEMALE = "female",
  PREFER_NOT_TO_SAY = "prefer_not_to_say",
}

export enum AccountVerificationType {
  PAN = "Pan",
  AADHAAR = "Aadhaar",
  VOTER_ID = "Voter Id",
}

export enum UserRole {
  GENERAL_USER = "general_user",
  INFLUENCER = "influencer",
  BRAND = "brand",
  EDUCATOR = "educator",
  VIDEOGRAPHER = "videographer",
}

/* ------------------- Interface ------------------- */
export interface IUser extends Document {
  // Core identity (all roles)
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  mobile: string;
  countryCode: string;
  role: UserRole;
  password: string;

  // Public profile (shown across roles; educators/influencers lean on this)
  bio?: string;
  headline?: string;
  location?: string;
  website?: string;
  heroImage?: string;
  social?: {
    instagram?: string;
    twitter?: string;
    linkedin?: string;
  };
  gender?: Gender;
  avatar?: string;
  interests?: string[];
  rating?: number; // aggregated from educator/influencer activities

  // KYC / Business (needed for payouts / compliance-heavy roles: educator, influencer, brand)
  pan?: string;
  gstin?: string;
  accountVerificationPhoto?: string;
  accountVerificationDocument?: string;
  accountVerificationId?: AccountVerificationType;
  verificationStatus: "pending" | "verified" | "not-verified";

  // Bank details for payouts
  bankDetails?: {
    bankName?: string;
    accountHolderName?: string;
    accountNumber?: string;
    ifscCode?: string;
    branchName?: string;
    branchLocation?: string;
    upiId?: string;
  };

  // System (all roles)
  fcmToken?: string;
  status: UserStatus;
  /** Set when an admin assigns the role; stops role inference from leftover profiles. */
  roleAssignedAt?: Date;
  lastLoginAt?: Date;
  lastActiveAt?: Date;
  refreshToken?: string;
  deviceTokens?: string[];

  // Compliance
  truecallerId?: string;
  agreedToTerms: boolean;
  isEmailVerified: boolean;
  isMobileVerified: boolean;
  truecallerVerified?: boolean;
  privacyPolicyAccepted: boolean;

  // Notifications
  notifications: {
    sms: boolean;
    push: boolean;
    email: boolean;
    frequency: "immediate" | "daily" | "weekly";
  };

  // Referral
  referralCode?: string;
  referredBy?: string;

  // Address
  city?: string;
  state?: string;
  country?: string;

  // Optional
  dateOfBirth?: Date;

  // Methods
  generateJWT(): string;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

/* ------------------- Schema ------------------- */
const UserSchema = new Schema<IUser>(
  {
    // Core identity (all roles)
    lastName: { type: String },
    firstName: { type: String },
    countryCode: { type: String },
    email: {
      index: true,
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
    },
    password: { type: String, required: true },
    username: { type: String, unique: true, index: true },
    mobile: { type: String, required: true, unique: true, index: true },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.GENERAL_USER,
    },

    // Public profile (shared surface; educators/influencers reuse this)
    interests: { type: [String], default: [] },
    bio: String,
    headline: { type: String, trim: true, maxlength: 160 },
    location: { type: String, trim: true, maxlength: 160 },
    website: { type: String, trim: true, maxlength: 200 },
    heroImage: { type: String, trim: true },
    social: {
      instagram: { type: String, trim: true, maxlength: 120 },
      twitter: { type: String, trim: true, maxlength: 120 },
      linkedin: { type: String, trim: true, maxlength: 120 },
    },
    avatar: String,
    gender: {
      type: String,
      enum: Object.values(Gender),
      default: Gender.PREFER_NOT_TO_SAY,
    },
    rating: { type: Number, min: 1, max: 5 },

    // KYC / Business (for payout-ready roles: educator, influencer, brand)
    pan: String,
    gstin: String,
    accountVerificationPhoto: String,
    accountVerificationId: {
      type: String,
      enum: Object.values(AccountVerificationType),
    },
    accountVerificationDocument: String,
    verificationStatus: {
      type: String,
      default: "pending",
      enum: ["pending", "verified", "not-verified"],
    },
    bankDetails: {
      bankName: { type: String, trim: true },
      accountHolderName: { type: String, trim: true },
      accountNumber: { type: String, trim: true },
      ifscCode: { type: String, trim: true, uppercase: true },
      branchName: { type: String, trim: true },
      branchLocation: { type: String, trim: true },
      upiId: { type: String, trim: true },
    },

    // System (all roles)
    status: {
      type: String,
      enum: Object.values(UserStatus),
      default: UserStatus.PENDING_VERIFICATION,
    },
    roleAssignedAt: Date,
    refreshToken: String,
    fcmToken: { type: String, unique: true, sparse: true },
    deviceTokens: { type: [String], default: [] },
    lastLoginAt: Date,
    lastActiveAt: Date,

    // Compliance
    isEmailVerified: { type: Boolean, default: false },
    isMobileVerified: { type: Boolean, default: false },
    agreedToTerms: { type: Boolean, default: false, required: true },
    privacyPolicyAccepted: { type: Boolean, default: false, required: true },

    // Truecaller
    truecallerVerified: { type: Boolean, default: false },
    truecallerId: String,

    // Notifications
    notifications: {
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      frequency: {
        type: String,
        enum: ["immediate", "daily", "weekly"],
        default: "immediate",
      },
    },

    // Referral
    referralCode: { type: String, index: true, sparse: true },
    referredBy: { type: String, index: true, sparse: true },

    // Address
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },

    // Optional
    dateOfBirth: Date,
  },
  { timestamps: true },
);

/* ------------------- Utilities ------------------- */
export const generateReferralCode = (ownerId: string) => {
  const prefix = "OWN";
  const randomPart = crypto.randomBytes(2).toString("hex");
  const ownerPart = ownerId.toString().slice(-4);
  return `${prefix}-${randomPart}-${ownerPart}`.toUpperCase();
};

/* ------------------- Hooks ------------------- */
UserSchema.pre("save", async function (next) {
  const user = this as IUser;
  if (!user.isModified("password")) return next();
  const salt = await bcrypt.genSalt(12);
  user.password = await bcrypt.hash(user.password, salt);
  next();
});

/* ------------------- Methods ------------------- */
UserSchema.methods.comparePassword = async function (
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

UserSchema.methods.generateJWT = function (): string {
  return jwt.sign({ id: this._id, email: this.email }, config.jwt.secret, {
    expiresIn: "7d",
  });
};

/* ------------------- Export ------------------- */
export const User = mongoose.model<IUser>("User", UserSchema);
