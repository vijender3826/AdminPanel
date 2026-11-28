import mongoose, { Schema, Document, model } from "mongoose";

export type TicketStatus = "pending" | "paid" | "cancelled" | "refunded";

export interface IWebinarTicket extends Document {
  webinar: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  amount: number;
  status: TicketStatus;
  paymentDetails?: any;
  createdAt: Date;
  updatedAt: Date;
}

const WebinarTicketSchema = new Schema<IWebinarTicket>(
  {
    webinar: { type: Schema.Types.ObjectId, ref: "Webinar", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, default: 0 },
    status: { type: String, enum: ["pending", "paid", "cancelled", "refunded"], default: "pending" },
    paymentDetails: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const WebinarTicket =
  mongoose.models.WebinarTicket || model<IWebinarTicket>("WebinarTicket", WebinarTicketSchema);
