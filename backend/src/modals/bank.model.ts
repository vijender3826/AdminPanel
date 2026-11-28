import mongoose, { Document, Schema } from "mongoose";

export interface IBank extends Document {
  name: string;
  isActive: boolean;
}

const bankSchema = new Schema<IBank>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

export const Bank = mongoose.model<IBank>("Bank", bankSchema);
