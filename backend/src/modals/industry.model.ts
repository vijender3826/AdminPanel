import mongoose, { Document, Schema } from "mongoose";

export interface IIndustry extends Document {
  name: string;
  description?: string;
  img?: string;
  createdAt: Date;
  updatedAt: Date;
}

const IndustrySchema = new Schema<IIndustry>(
  {
    name: { type: String, required: true, trim: true, unique: true, index: true },
    description: { type: String, trim: true },
    img: { type: String },
  },
  { timestamps: true }
);

const Industry = mongoose.model<IIndustry>("Industry", IndustrySchema);
export default Industry;
