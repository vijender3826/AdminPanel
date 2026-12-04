import { profileStatusNotifier } from "./plugins/profileStatusNotifier";
import mongoose, { Document, Schema } from "mongoose";
import { UserRole } from "./user.model";

export type PortfolioSourceType = "link" | "upload";
export type PricingType = "hourly" | "daily" | "project";
export type VideographerStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";
export type CollabType =
  | "product-launch"
  | "sponsored-content"
  | "brand-collaboration"
  | "testimonial"
  | "product-review"
  | "tutorial"
  | "other";
export type VisibilityType = "public" | "private";

export interface IVideographerShoutout {
  price?: number;
  deliveryDays?: number;
  isEnabled?: boolean;
  voiceMinPrice?: number;
  videoMinPrice?: number;
  textMinPrice?: number;
}

export interface IPricingPackage {
  name: string;
  type: PricingType;
  price: number;
  currency?: string;
  description?: string;
  deliverables?: string[];
  revisionsIncluded?: number;
  durationHours?: number;
  durationDays?: number;
  addOns?: string[];
}

export interface IEquipmentItem {
  category:
    | "camera"
    | "lens"
    | "drone"
    | "lighting"
    | "audio"
    | "accessory"
    | "other";
  name: string;
  brand?: string;
  model?: string;
  owned?: boolean;
  notes?: string;
}

export interface IPortfolioItem {
  url: string;
  title?: string;
  thumbnail?: string;
  sourceType?: PortfolioSourceType;
  category?: string;
  durationSeconds?: number;
  tags?: string[];
  isFeatured?: boolean;
}

export interface IVideographer extends Document {
  bio?: string;
  shortBio?: string;
  city?: string;
  state?: string;
  country?: string;
  categories: string[];
  portfolio: IPortfolioItem[];
  userId: Schema.Types.ObjectId;
  workExperience: {
    role?: string;
    title?: string;
    years?: number;
    endDate?: Date;
    startDate?: Date;
    description?: string;
    organization?: string;
  }[];
  equipments: IEquipmentItem[];
  skills: string[];
  languages?: string[];
  pricingPackages: IPricingPackage[];
  shoutout?: IVideographerShoutout;
  contentStrategies?: string[];
  contentStyle?: string;
  collabTypes?: CollabType[];
  visibility?: VisibilityType;
  availability?: {
    timezone?: string;
    availableTo?: Date;
    availableFrom?: Date;
    blockedDates?: Date[];
  };
  earnings?: {
    total?: number;
    pending?: number;
    released?: number;
    rejected?: number;
  };
  campaignStats?: {
    approved?: number;
    revisions?: number;
    activeProjects?: number;
    pendingSubmissions?: number;
  };
  campaignHistory?: mongoose.Types.ObjectId[];
  paymentConfig?: {
    preferredGateway?: "razorpay" | "stripe" | "bank";
    payoutAccountId?: string;
  };
  status: VideographerStatus;
  createdAt: Date;
  updatedAt: Date;
}

const VideographerSchema = new Schema<IVideographer>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },
    bio: { type: String, trim: true },
    shortBio: { type: String, trim: true, maxlength: 160 },
    categories: { type: [String], default: [] },
    contentStrategies: { type: [String], default: [] },
    contentStyle: { type: String, trim: true },
    collabTypes: {
      type: [String],
      enum: [
        "product-launch",
        "sponsored-content",
        "brand-collaboration",
        "testimonial",
        "product-review",
        "tutorial",
        "other",
      ],
      default: [],
    },
    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
      index: true,
    },
    portfolio: [
      {
        url: { type: String, required: true },
        portfolioType : {
          type : String, 
          enum : ["video", "post"],
          required : true
        },
        title: { type: String },
        thumbnail: { type: String },
        sourceType: { type: String, enum: ["link", "upload"], default: "link" },
        category: { type: String },
        durationSeconds: Number,
        tags: [String],
        isFeatured: { type: Boolean, default: false },
      },
    ],
    workExperience: [
      {
        title: String,
        role: String,
        years: Number,
        endDate: Date,
        startDate: Date,
        description: String,
        organization: String,
      },
    ],
    equipments: [
      {
        category: {
          type: String,
          enum: [
            "camera",
            "lens",
            "drone",
            "lighting",
            "audio",
            "accessory",
            "other",
          ],
          default: "camera",
        },
        name: { type: String, required: true },
        brand: String,
        model: String,
        owned: { type: Boolean, default: true },
        notes: String,
      },
    ],
    pricingPackages: [
      {
        name: { type: String, required: true },
        type: {
          type: String,
          enum: ["hourly", "daily", "project"],
          default: "project",
        },
        price: { type: Number, default: 0 },
        currency: { type: String, default: "INR" },
        description: String,
        deliverables: [String],
        revisionsIncluded: { type: Number, default: 1 },
        durationHours: Number,
        durationDays: Number,
        addOns: [String],
      },
    ],
    shoutout: {
      price: { type: Number, default: 0 },
      deliveryDays: { type: Number, default: 0 },
      isEnabled: { type: Boolean, default: false },
      voiceMinPrice: { type: Number, default: 0 },
      videoMinPrice: { type: Number, default: 0 },
      textMinPrice: { type: Number, default: 0 },
    },
    skills: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    availability: {
      availableFrom: Date,
      availableTo: Date,
      blockedDates: [Date],
      timezone: { type: String, default: "Asia/Kolkata" },
    },
    earnings: {
      total: { type: Number, default: 0 },
      pending: { type: Number, default: 0 },
      released: { type: Number, default: 0 },
      rejected: { type: Number, default: 0 },
    },
    campaignStats: {
      activeProjects: { type: Number, default: 0 },
      pendingSubmissions: { type: Number, default: 0 },
      revisions: { type: Number, default: 0 },
      approved: { type: Number, default: 0 },
    },
    campaignHistory: [
      { type: mongoose.Schema.Types.ObjectId, ref: "CampaignAssignment" },
    ],
    paymentConfig: {
      preferredGateway: { type: String, enum: ["razorpay", "stripe", "bank"] },
      payoutAccountId: { type: String },
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

VideographerSchema.index({ userId: 1 }, { unique: true });
VideographerSchema.index({ categories: 1 });
VideographerSchema.index({ skills: 1 });

// When a videographer is approved, ensure the linked user role is updated
VideographerSchema.pre("save", async function (next) {
  if (this.isModified("status") && this.status === "approved") {
    const userId = (this as any).userId?.toString?.();
    if (userId) {
      await mongoose
        .model("User")
        .updateOne({ _id: userId }, { $set: { role: UserRole.VIDEOGRAPHER } })
        .exec();
    }
  }
  next();
});

// Notify the user when an admin changes this profile's status (approved / rejected / …).
VideographerSchema.plugin(profileStatusNotifier(UserRole.VIDEOGRAPHER));

const Videographer =
  mongoose.models.Videographer ||
  mongoose.model<IVideographer>("Videographer", VideographerSchema);
export default Videographer;
