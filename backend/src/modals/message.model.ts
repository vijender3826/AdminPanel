import mongoose, { Document, Schema, Types } from "mongoose";

export type ChatMessageType =
  | "text"
  | "image"
  | "video"
  | "file"
  | "payment_link"
  | "system";

export interface ChatAttachment {
  url: string;
  name?: string;
  size?: number;
  mimeType?: string;
  kind?: "image" | "video" | "file";
}

export interface ChatPaymentMeta {
  amount?: number;
  remainingAmount?: number;
  currency?: string;
  currencySymbol?: string;
  paymentLink?: string;
  source?: "shoutout" | "campaign" | "manual";
  title?: string;
  description?: string;
}

export interface ChatMessagePayload {
  text?: string;
  messageType?: ChatMessageType;
  attachments?: ChatAttachment[];
  payment?: ChatPaymentMeta | null;
  metadata?: Record<string, any>;
}

export interface IMessage extends Document {
  text: string;
  createdAt: Date;
  updatedAt: Date;
  sender: Types.ObjectId;
  receiver: Types.ObjectId;
  status: "sent" | "delivered" | "read";
  readAt?: Date | null;
}

const messageSchema = new Schema<IMessage>(
  {
    sender: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId,
    },
    receiver: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId,
    },
    text: {
      type: String,
      required: true,
      minlength: [1, "Message cannot be empty"],
      maxlength: [20000, "Message too long"],
    },
    status: {
      type: String,
      default: "sent",
      enum: ["sent", "delivered", "read"],
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });
export const Message = mongoose.model<IMessage>("Message", messageSchema);
