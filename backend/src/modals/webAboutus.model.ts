import mongoose, { Document, Schema, model } from "mongoose";

export interface JourneyItem {
  title: string;
  description: string;
}

export interface IWebAboutus extends Document {
  title: string;
  description: string;
  mainImageUrl?: string;
  isActive: boolean;
  sectionType: "main" | "section";
  journeyLabel?: string;
  journeyMainTitle?: string;
  journeyTimeline?: JourneyItem[];
  createdAt: Date;
  updatedAt: Date;
}

const WebAboutusSchema = new Schema<IWebAboutus>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    mainImageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    sectionType: {
      type: String,
      enum: ["main", "section"],
      default: "main",
    },
    journeyLabel: {
      type: String,
      trim: true,
      default: "",
    },
    journeyMainTitle: {
      type: String,
      trim: true,
      default: "",
    },
    journeyTimeline: [
      {
        title: {
          type: String,
          trim: true,
          default: "",
        },
        description: {
          type: String,
          default: "",
        },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export const WebAboutus = mongoose.models.WebAboutus || model<IWebAboutus>("WebAboutus", WebAboutusSchema);
