import mongoose, { Schema, model, Document } from "mongoose";

interface IWebHeroSection extends Document {
  subtitleText: string;
  mainTitle: string;
  leftPhoneImage: string;
  centerPhoneImage: string;
  rightPhoneImage: string;
  buttonText: string;
  buttonLink: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const webHeroSectionSchema = new Schema<IWebHeroSection>(
  {
    subtitleText: {
      type: String,
      required: true,
      trim: true,
      default: "The Ultimate Platform",
    },
    mainTitle: {
      type: String,
      required: true,
      trim: true,
      default: "Connecting Creators, Brands & Fans",
    },
    leftPhoneImage: {
      type: String,
      required: true,
      default: "public/images/about/phone2.png",
    },
    centerPhoneImage: {
      type: String,
      required: true,
      default: "public/images/about/phone-about.png",
    },
    rightPhoneImage: {
      type: String,
      required: true,
      default: "public/images/about/phone4.png",
    },
    buttonText: {
      type: String,
      required: true,
      default: "Get The Mobile App",
    },
    buttonLink: {
      type: String,
      required: true,
      default: "#download",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const WebHeroSection = mongoose.models.WebHeroSection || model<IWebHeroSection>("WebHeroSection", webHeroSectionSchema);
