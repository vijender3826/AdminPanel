import mongoose, { Schema, Document, model } from "mongoose";

export interface ICourseModule extends Document {
  course: mongoose.Types.ObjectId;
  title: string;
  order: number;
  lessons: Array<{
    title: string;
    type: "video" | "pdf" | "slide" | "quiz";
    url?: string;
    content?: string;
    durationMinutes?: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const CourseModuleSchema = new Schema<ICourseModule>(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title: { type: String, required: true },
    order: { type: Number, default: 0 },
    lessons: [
      {
        title: { type: String, required: true },
        type: { type: String, enum: ["video", "pdf", "slide", "quiz"], default: "video" },
        url: { type: String },
        content: { type: String },
        durationMinutes: { type: Number },
      },
    ],
  },
  { timestamps: true }
);

export const CourseModule =
  mongoose.models.CourseModule || model<ICourseModule>("CourseModule", CourseModuleSchema);
