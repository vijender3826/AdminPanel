import mongoose, { Schema, Document, Types } from "mongoose";

/** Notification status */
export enum NotificationStatus {
  READ = "read",
  UNREAD = "unread",
  DELETED = "deleted",
}

/** Supported actor roles */
export type NotificationActorRole =
  | "admin"
  | "general_user"
  | "user"
  | "brand"
  | "influencer"
  | "videographer";

/** Notification type for advanced barter/marketplace system */
export enum NotificationType {
  // Listings
  LISTING_CREATED = "listing_created", // New listing posted
  LISTING_UPDATED = "listing_updated", // Listing updated
  LISTING_EXPIRED = "listing_expired", // Listing expired
  LISTING_BOOKMARKED = "listing_bookmarked", // Someone bookmarked your listing
  LISTING_COMMENTED = "listing_commented", // Comment on your listing
  LISTING_LIKED = "listing_liked", // Someone liked your listing

  // Offers / Negotiation
  OFFER_MADE = "offer_made", // Offer made on listing
  OFFER_ACCEPTED = "offer_accepted", // Offer accepted
  OFFER_REJECTED = "offer_rejected", // Offer rejected
  OFFER_CANCELLED = "offer_cancelled", // Offer cancelled by sender
  COUNTER_OFFER = "counter_offer", // Counter-offer made

  // Trades / Orders
  TRADE_INITIATED = "trade_initiated", // Trade started
  TRADE_COMPLETED = "trade_completed", // Trade completed successfully
  TRADE_CANCELLED = "trade_cancelled", // Trade cancelled
  ORDER_PLACED = "order_placed", // Order placed (paid)
  ORDER_SHIPPED = "order_shipped", // Order shipped
  ORDER_DELIVERED = "order_delivered", // Order delivered
  ORDER_CANCELLED = "order_cancelled", // Order cancelled by seller/buyer
  ORDER_CREATED = "order_created", // Order created notification (seller)
  ORDER_CONFIRMATION = "order_confirmation", // Order confirmation for buyer
  ORDER_CREATED_ADMIN = "order_created_admin", // Admin notified when order created

  // Messaging / Interactions
  MESSAGE_RECEIVED = "message_received", // New message received
  PROFILE_VIEWED = "profile_viewed", // Someone viewed your profile
  FOLLOW_REQUEST = "follow_request", // Someone requested to follow you
  FOLLOW_APPROVED = "follow_approved", // Follow request approved

  // Support / Tickets
  TICKET_CREATED = "ticket_created",
  TICKET_CREATED_ADMIN = "ticket_created_admin",
  TICKET_ASSIGNED = "ticket_assigned",
  TICKET_STATUS_UPDATE = "ticket_status_update",

  // Field Operations
  DAILY_VISIT_SCHEDULED = "daily_visit_scheduled",
  DAILY_VISIT_LOCKED = "daily_visit_locked",
  DAILY_VISIT_CHECK_IN = "daily_visit_check_in",
  DAILY_VISIT_CHECK_OUT = "daily_visit_check_out",

  // System / Alerts
  ACCOUNT_CREATED = "account_created", // Welcome notification after signup
  ACCOUNT_LOGIN = "account_login", // Login activity notification
  CAMPAIGN_CREATED = "campaign_created",
  CAMPAIGN_UPDATED = "campaign_updated",
  CAMPAIGN_COMPLETED = "campaign_completed",
  CAMPAIGN_INVITATION = "campaign_invitation",
  CAMPAIGN_INVITATION_STATUS = "campaign_invitation_status",
  CAMPAIGN_APPLICATION = "campaign_application",
  CAMPAIGN_APPLICATION_STATUS = "campaign_application_status",
  SHOUTOUT_CREATED = "shoutout_created",
  SHOUTOUT_STATUS_UPDATE = "shoutout_status_update",
  SHOUTOUT_APPLICATION = "shoutout_application",
  SHOUTOUT_APPLICATION_STATUS = "shoutout_application_status",
  SYSTEM_ALERT = "system_alert", // Important system notifications
  ACCOUNT_STATUS_UPDATED = "account_status_updated", // Admin changed account status
  ROLE_UPDATED = "role_updated", // Admin changed the user's role
  ADMIN_BROADCAST = "admin_broadcast", // Custom notification sent from the admin panel
  GENERAL = "general", // Generic notifications
}

export interface INotificationParticipant {
  user: Types.ObjectId;
  role: NotificationActorRole;
  model: "User" | "Admin" | "SalesNetwork";
}

/** Notification Document Interface */
export interface INotification extends Document {
  type: NotificationType;
  title: string;
  message: string;
  /** Optional image (custom admin notifications); also sent as the push big picture. */
  image?: string;
  /** Extra payload sent with the push (e.g. event, role, status) so the app can react. */
  data?: Record<string, any>;
  /** Groups the per-user copies of one admin broadcast. */
  broadcastId?: string;
  status: NotificationStatus;
  from: INotificationParticipant;
  to: INotificationParticipant;
  related?: {
    entity: "Post" | "Message" | "Task" | string;
    ref: Types.ObjectId;
  };
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ParticipantSchema = new Schema<INotificationParticipant>(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "model",
    },
    model: {
      type: String,
      required: true,
      enum: ["User", "Admin", "SalesNetwork"],
    },
    role: {
      type: String,
      required: true,
      enum: [
        "admin",
        "general_user",
        "user",
        "brand",
        "influencer",
        "videographer",
      ],
    },
  },
  { _id: false }
);

/** Notification Schema */
const NotificationSchema = new Schema<INotification>(
  {
    type: {
      type: String,
      required: true,
      default: NotificationType.GENERAL,
      enum: Object.values(NotificationType),
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    image: { type: String, trim: true },
    data: { type: Schema.Types.Mixed },
    broadcastId: { type: String, index: true },
    status: {
      type: String,
      default: NotificationStatus.UNREAD,
      enum: Object.values(NotificationStatus),
    },
    from: { type: ParticipantSchema, required: true },
    to: { type: ParticipantSchema, required: true },
    related: {
      entity: { type: String },
      ref: { type: mongoose.Schema.Types.ObjectId },
    },
    readAt: { type: Date },
  },
  { timestamps: true }
);

/** Indexes for fast querying */
NotificationSchema.index({ type: 1 });
NotificationSchema.index({ createdAt: -1 });
NotificationSchema.index({ "from.user": 1, createdAt: -1 });
NotificationSchema.index({ "to.user": 1, "to.role": 1, createdAt: -1 });
NotificationSchema.index({ status: 1, createdAt: -1 });
NotificationSchema.index({ "related.entity": 1, "related.ref": 1 });

export const Notification = mongoose.model<INotification>(
  "Notification",
  NotificationSchema
);
