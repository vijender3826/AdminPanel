import mongoose, { Schema, Document, model } from "mongoose";

export type EnrollmentStatus = "enrolled" | "completed" | "refunded";

export interface ICourseEnrollment extends Document {
  course: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  status: EnrollmentStatus;
  progress?: number;
  certificateUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CourseEnrollmentSchema = new Schema<ICourseEnrollment>(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: {
      type: String,
      enum: ["enrolled", "completed", "refunded"],
      default: "enrolled",
    },
    progress: { type: Number, default: 0 },
    certificateUrl: { type: String },
  },
  { timestamps: true }
);

export const CourseEnrollment =
  mongoose.models.CourseEnrollment ||
  model<ICourseEnrollment>("CourseEnrollment", CourseEnrollmentSchema);
