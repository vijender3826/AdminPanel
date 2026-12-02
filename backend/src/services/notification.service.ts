import admin from "../utils/firebase";
import { config } from "../config/config";
import Admin from "../modals/admin.model";
import mongoose, { Types } from "mongoose";
import { User } from "../modals/user.model";
import ApiResponse from "../utils/ApiResponse";
import { paginationResult } from "../utils/helper";
import { collectUserDeviceTokens, removeUserFcmToken } from "./fcmToken.service";
// import { emitNotification } from "../config/socket.io";
import { Request, Response, NextFunction } from "express";
import { sendEmail } from "../utils/notificationEmailService";
import { NotificationMessages } from "../config/notificationMessages";
import {
  Notification,
  NotificationStatus,
  NotificationType,
} from "../modals/notification.model";

export enum UserRole {
  GENERAL_USER = "general_user",
  USER = "user",
  BRAND = "brand",
  INFLUENCER = "influencer",
  VIDEOGRAPHER = "videographer",
  ADMIN = "admin",
}

interface SendNotificationOptions {
  type: string;
  title: string;
  message: string;
  toUserId: string;
  toRole: UserRole;
  fromUser?: { _id: string; role: UserRole };
  data?: Record<string, string | number | boolean | null | undefined>;
  /** Public image URL shown in the push (big picture) and in the in-app list. */
  image?: string;
}

interface DualNotifyOptions {
  type: string;
  senderId: string;
  receiverId: string;
  senderRole: UserRole;
  receiverRole: UserRole;
  context: Record<string, string | number | Date>;
}

interface SingleNotifyOptions {
  type: string;
  toUserId: string;
  toRole: UserRole;
  direction?: "sender" | "receiver";
  context: Record<string, string | number | Date>;
  fromUser?: { _id: string; role: UserRole };
}

const cleanCopy = (input: string): string =>
  (input || "")
    .replace(/\s+/g, " ")
    .trim();

const normalizeNotificationRole = (role?: string): UserRole => {
  const normalized = String(role || "").trim().toLowerCase();
  switch (normalized) {
    case "general_user":
    case "general-user":
    case "general user":
    case "user":
      return UserRole.GENERAL_USER;
    case "brand":
      return UserRole.BRAND;
    case "influencer":
      return UserRole.INFLUENCER;
    case "videographer":
      return UserRole.VIDEOGRAPHER;
    case "admin":
    case "super_admin":
    case "sub_admin":
    case "support_admin":
      return UserRole.ADMIN;
    default:
      return UserRole.GENERAL_USER;
  }
};

const getMessaging = () => {
  if (!admin || admin.apps.length === 0) return null;
  return admin.messaging();
};

const shouldPruneFcmToken = (errorCode?: string): boolean => {
  if (!errorCode) return false;
  return [
    "messaging/invalid-registration-token",
    "messaging/registration-token-not-registered",
    "messaging/invalid-argument",
  ].includes(errorCode);
};

/** FCM message body shared by single and multicast sends; adds the big-picture image when given. */
const buildPushPayload = ({
  title,
  message,
  image,
  data,
}: {
  title: string;
  message: string;
  image?: string;
  data: Record<string, string>;
}) => ({
  notification: image ? { title, body: message, imageUrl: image } : { title, body: message },
  data,
  android: {
    priority: "high" as const,
    ...(image ? { notification: { imageUrl: image } } : {}),
  },
  apns: {
    payload: { aps: { sound: "default", ...(image ? { "mutable-content": 1 } : {}) } },
    ...(image ? { fcmOptions: { imageUrl: image } } : {}),
  },
});

const sendPushToTokens = async ({
  userId,
  tokens,
  title,
  message,
  type,
  notificationId,
  data,
  image,
}: {
  userId: string;
  tokens: string[];
  title: string;
  message: string;
  type: string;
  notificationId: string;
  data?: Record<string, string | number | boolean | null | undefined>;
  image?: string;
}) => {
  console.log("[Push Notification] sendPushToTokens called", {
    userId,
    tokensCount: tokens.length,
    type,
    title,
    timestamp: new Date().toISOString(),
  });

  const messaging = getMessaging();
  console.log("[Push Notification] Firebase messaging initialized:", {
    messagingAvailable: !!messaging,
    tokensCount: tokens.length,
  });

  if (!messaging) {
    console.log(
      "[Push Error] Firebase messaging not available - cannot send push notifications",
    );
    return;
  }

  if (tokens.length === 0) {
    console.log("[Push Error] No device tokens available for user", { userId });
    return;
  }

  const payloadData: Record<string, string> = {
    type,
    notificationId,
  };
  if (image) payloadData.image = image;

  if (data) {
    for (const [key, value] of Object.entries(data)) {
      if (value === null || value === undefined) continue;
      payloadData[key] = String(value);
    }
  }

  console.log("[Push Notification] Payload prepared", {
    userId,
    tokensCount: tokens.length,
    dataKeys: Object.keys(payloadData),
  });

  if (tokens.length === 1) {
    console.log("[Push Notification] Sending to single token", {
      userId,
      tokenLength: tokens[0].length,
      type,
    });

    try {
      const response = await messaging.send({
        token: tokens[0],
        ...buildPushPayload({ title, message, image, data: payloadData }),
      });

      console.log("[Push Notification] Single push sent successfully", {
        userId,
        messageId: response,
        timestamp: new Date().toISOString(),
      });

      return;
    } catch (error: any) {
      const code = error?.code as string | undefined;
      console.log("[Push Error] Single push send failed", {
        userId,
        errorCode: code,
        errorMessage: error?.message || String(error),
        errorName: error?.name,
      });

      if (shouldPruneFcmToken(code)) {
        console.log("[Push Error] Pruning invalid FCM token", { userId });
        await removeUserFcmToken(userId, tokens[0]);
      }

      return;
    }
  }

  console.log("[Push Notification] Sending to multiple tokens", {
    userId,
    tokensCount: tokens.length,
    type,
  });

  try {
    const response = await messaging.sendEachForMulticast({
      tokens,
      ...buildPushPayload({ title, message, image, data: payloadData }),
    });

    console.log("[Push Notification] Multicast push sent", {
      userId,
      successCount: response.successCount,
      failureCount: response.failureCount,
      timestamp: new Date().toISOString(),
    });

    const invalidTokens: string[] = [];
    response.responses.forEach((result, index) => {
      if (!result.success) {
        const code = (result.error as any)?.code as string | undefined;
        const token = tokens[index];
        if (token && shouldPruneFcmToken(code)) {
          invalidTokens.push(token);
        }

        console.log("[Push Error] Multicast push failed for token", {
          userId,
          tokenIndex: index,
          errorCode: code,
          errorMessage: (result.error as any)?.message || "Unknown error",
        });
      } else {
        console.log("[Push Notification] Multicast push succeeded for token", {
          userId,
          tokenIndex: index,
        });
      }
    });

    if (invalidTokens.length > 0) {
      console.log(
        "[Push Notification] Removing invalid tokens",
        {
          userId,
          invalidTokensCount: invalidTokens.length,
        },
      );

      await Promise.all(
        invalidTokens.map((invalidToken) =>
          removeUserFcmToken(userId, invalidToken),
        ),
      );
    }
  } catch (error: any) {
    console.log("[Push Error] Multicast push send failed", {
      userId,
      errorCode: error?.code,
      errorMessage: error?.message || String(error),
      tokensCount: tokens.length,
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Push one message to many users (admin broadcast). Tokens are sent in FCM multicast chunks
 * of 500; invalid tokens are pruned. Returns the number of successful deliveries.
 */
export const sendBulkPush = async ({
  users,
  title,
  message,
  image,
  data,
}: {
  users: Array<{ _id: any; fcmToken?: string; deviceTokens?: string[] }>;
  title: string;
  message: string;
  image?: string;
  data: Record<string, string>;
}): Promise<number> => {
  const messaging = getMessaging();
  if (!messaging) {
    console.log("[Push Error] Firebase messaging not available - broadcast push skipped");
    return 0;
  }
  const tokenOwner = new Map<string, string>();
  for (const user of users) {
    for (const token of collectUserDeviceTokens(user)) tokenOwner.set(token, String(user._id));
  }
  const tokens = Array.from(tokenOwner.keys());
  const payload = buildPushPayload({
    title: cleanCopy(title),
    message: cleanCopy(message),
    image,
    data: { ...data, ...(image ? { image } : {}) },
  });
  let delivered = 0;
  for (let i = 0; i < tokens.length; i += 500) {
    const chunk = tokens.slice(i, i + 500);
    try {
      const response = await messaging.sendEachForMulticast({ tokens: chunk, ...payload });
      delivered += response.successCount;
      await Promise.all(
        response.responses.map((r, idx) => {
          const code = (r.error as any)?.code as string | undefined;
          if (!r.success && shouldPruneFcmToken(code)) {
            const token = chunk[idx];
            return removeUserFcmToken(tokenOwner.get(token) as string, token);
          }
          return null;
        }),
      );
    } catch (error: any) {
      console.log("[Push Error] Broadcast chunk failed", { error: error?.message || String(error) });
    }
  }
  return delivered;
};

export const NotificationService = {
  async send(
    options: SendNotificationOptions,
    authUser?: { _id: string; role: UserRole }
  ) {
    const { type, title, message, toRole, toUserId, fromUser } = options;
    const sender = fromUser || authUser;

    console.log("[Notification Service] send() called", {
      type,
      toUserId,
      toRole,
      fromUserId: sender?._id,
      fromUserRole: sender?.role,
      timestamp: new Date().toISOString(),
    });

    if (!sender) {
      console.log("[Notification Service ERROR] No sender information provided", {
        toUserId,
        type,
      });
      throw new Error("Sender information is missing.");
    }

    let notification: any;

    const resolveParticipant = async (
      id: string,
      role: UserRole,
    ): Promise<{ doc: any; model: "Admin" | "User" | "SalesNetwork" }> => {
      if (role === UserRole.ADMIN) {
        const adminDoc = await Admin.findById(id).lean();
        return { doc: adminDoc, model: "Admin" };
      }

      const userDoc = await User.findById(id).lean();
      if (userDoc) return { doc: userDoc, model: "User" };

      return { doc: null, model: "User" };
    };

    try {
      console.log("[Notification Service] Resolving participant documents", {
        recipientId: toUserId,
        senderId: sender._id,
      });

      const [recipientResolved, senderResolved] = await Promise.all([
        resolveParticipant(toUserId, toRole),
        resolveParticipant(sender._id, sender.role),
      ]);

      const recipient = recipientResolved.doc;
      const senderEntity = senderResolved.doc;

      if (!recipient) {
        console.log("[Notification Service ERROR] Recipient not found", {
          toUserId,
          toRole,
        });
        throw new Error(`Recipient not found: ${toUserId}`);
      }

      if (!senderEntity) {
        console.log("[Notification Service ERROR] Sender not found", {
          senderId: sender._id,
          senderRole: sender.role,
        });
        throw new Error(`Sender not found: ${sender._id}`);
      }

      console.log("[Notification Service] Participants resolved successfully", {
        recipientId: toUserId,
        senderId: sender._id,
      });

      notification = await Notification.create({
        type,
        title,
        message,
        ...(options.image ? { image: options.image } : {}),
        ...(options.data ? { data: options.data } : {}),
        to: {
          role: normalizeNotificationRole(toRole),
          model: recipientResolved.model,
          user: new Types.ObjectId(toUserId),
        },
        from: {
          model: senderResolved.model,
          role: normalizeNotificationRole(sender.role),
          user: new Types.ObjectId(sender._id),
        },
      });

      console.log("[Notification Service] Notification record created in DB", {
        notificationId: notification._id,
        type,
      });

      const preferences = (recipient as any)?.notifications || {};
      const pushAllowed = preferences.push !== false;
      const emailAllowed = preferences.email !== false;

      console.log("[Notification Service] User preferences", {
        toUserId,
        pushAllowed,
        emailAllowed,
      });

      const tasks: Promise<any>[] = [];

      const deviceTokens = collectUserDeviceTokens(recipient);
      const email =
        (recipient as any)?.email ||
        (recipient as any)?.contactEmail ||
        (recipient as any)?.contactPersonEmail;

      console.log("[Notification Service] Collected delivery channels", {
        toUserId,
        deviceTokensCount: deviceTokens.length,
        emailProvided: !!email,
        pushAllowed,
        emailAllowed,
      });

      // --- Push Notification ---
      if (pushAllowed && deviceTokens.length > 0) {
        console.log("[Notification Service] Scheduling push notification", {
          toUserId,
          deviceTokensCount: deviceTokens.length,
        });

        const safeTitle = cleanCopy(title);
        const safeMessage = cleanCopy(message);
        tasks.push(
          sendPushToTokens({
            userId: toUserId,
            tokens: deviceTokens,
            type,
            title: safeTitle,
            message: safeMessage,
            notificationId: notification._id.toString(),
            data: options.data,
            image: options.image,
          }),
        );
      } else {
        console.log(
          "[Notification Service] Push notification skipped",
          {
            toUserId,
            pushAllowed,
            deviceTokensCount: deviceTokens.length,
          },
        );
      }

      // --- Email Notification ---
      if (emailAllowed && email && config?.email?.enabled) {
        console.log("[Notification Service] Scheduling email notification", {
          toUserId,
          toEmail: email,
        });

        const senderName =
          senderEntity?.fullName ||
          senderEntity?.name ||
          senderEntity?.businessName ||
          senderEntity?.contactPerson ||
          "Notification Service";

        const senderEmail =
          senderEntity?.email ||
          senderEntity?.contactEmail ||
          config?.email?.from;

        tasks.push(
          sendEmail({
            to: email,
            subject: title,
            text: message,
            html: `<p>${message}</p>`,
            from: {
              name: senderName,
              email: senderEmail,
            },
          }).catch((err) => {
            console.log("[Email Error]", {
              toEmail: email,
              error: err.message,
            });
          })
        );
      } else {
        console.log("[Notification Service] Email notification skipped", {
          toUserId,
          emailAllowed,
          emailProvided: !!email,
          emailConfigEnabled: config?.email?.enabled,
        });
      }

      // --- SMS Notification ---
      // if (smsAllowed && mobile && config.sms.enabled) {
      //   tasks.push(
      //     sendSMS({ to: mobile, message }).catch((err) =>
      //       console.log(`[SMS Error] mobile=${mobile}: ${err.message}`)
      //     )
      //   );
      // }

      console.log("[Notification Service] Executing all notification tasks", {
        toUserId,
        tasksCount: tasks.length,
      });

      await Promise.all(tasks);

      console.log("[Notification Service] All notification tasks completed", {
        toUserId,
        notificationId: notification._id,
        timestamp: new Date().toISOString(),
      });

      // emitNotification(toUserId, {
      //   title,
      //   body: message,
      //   data: {
      //     type,
      //     notificationId,
      //   },
      // });
    } catch (err: any) {
      console.log("[Notification Critical ERROR]", {
        errorMessage: err.message,
        errorName: err.name,
        errorStack: err.stack,
        toUserId,
        type,
        notificationId: notification?._id,
        timestamp: new Date().toISOString(),
      });
      if (!notification) throw err;
    }

    return notification;
  },
};

export async function sendDualNotification({
  type,
  context,
  senderId,
  senderRole,
  receiverId,
  receiverRole,
}: DualNotifyOptions) {
  const template = NotificationMessages[type];
  if (!template) throw new Error(`Notification template not found: ${type}`);

  const [receiverMsg, senderMsg] = [
    template.receiver(context),
    template.sender(context),
  ];

  await Promise.all([
    NotificationService.send({
      type,
      toUserId: receiverId,
      toRole: receiverRole,
      title: receiverMsg.title,
      message: receiverMsg.message,
      fromUser: { _id: senderId, role: senderRole },
    }),
    NotificationService.send({
      type,
      toUserId: senderId,
      toRole: senderRole,
      title: senderMsg.title,
      message: senderMsg.message,
      fromUser: { _id: receiverId, role: receiverRole },
    }),
  ]);
}

export async function sendSingleNotification({
  type,
  context,
  toUserId,
  toRole,
  fromUser,
  direction = "receiver",
}: SingleNotifyOptions) {
  const template = NotificationMessages[type]?.[direction];
  if (!template) throw new Error(`Missing notification template for ${type}`);

  const { title, message } = template(context);

  await NotificationService.send({
    type,
    title,
    toRole,
    message,
    toUserId,
    fromUser,
  });
}

export const sendAccountCreatedNotification = async ({
  userId,
  role = UserRole.USER,
  name,
}: {
  userId: string;
  role?: UserRole;
  name?: string;
}) => {
  const label = name?.trim() || "there";
  await NotificationService.send({
    type: NotificationType.ACCOUNT_CREATED,
    title: `Welcome, ${label}`,
    message:
      "Your account is now active. Complete your profile to receive relevant collaborations and updates.",
    toUserId: userId,
    toRole: normalizeNotificationRole(role),
    // self-sent system-style record to keep notifications consistent in history
    fromUser: { _id: userId, role: normalizeNotificationRole(role) },
  });
};

export const sendLoginActivityNotification = async ({
  userId,
  role = UserRole.USER,
  name,
}: {
  userId: string;
  role?: UserRole;
  name?: string;
}) => {
  const label = name?.trim() || "there";
  await NotificationService.send({
    type: NotificationType.ACCOUNT_LOGIN,
    title: `Welcome back, ${label}`,
    message:
      "Your account was accessed successfully. If this wasn't you, please change your password and contact support.",
    toUserId: userId,
    toRole: normalizeNotificationRole(role),
    fromUser: { _id: userId, role: normalizeNotificationRole(role) },
  });
};

export const getAllNotifications = async (
  req: Request & { user?: any },
  res: Response,
  next: NextFunction
) => {
  try {
    const { user } = req;
    const { page = 1, limit = 10 } = req.query;

    const pageNumber = Math.max(parseInt(page as string, 10) || 1, 1);
    const limitNumber = Math.max(parseInt(limit as string, 10) || 10, 10);

    const userObjectId = new Types.ObjectId(user._id);

    const normalizedRole = normalizeNotificationRole(user.role);
    // Match on the user id only: an admin can change a user's role, and the user must
    // still see notifications sent under the previous role.
    const matchStage =
      normalizedRole === UserRole.ADMIN ? {} : { "to.user": userObjectId };

    const notifications = await Notification.find(matchStage)
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * limitNumber)
      .limit(limitNumber)
      .populate([
        {
          path: "to.user",
          select:
            "firstName lastName email phone username name fullName businessName role contactPerson notificationPreferences",
        },
        {
          path: "from.user",
          select:
            "firstName lastName email phone username name fullName businessName role contactPerson notificationPreferences",
        },
      ])
      .lean();

    const getDisplayName = (doc: any) => {
      if (!doc) return undefined;
      return (
        doc.fullName ||
        doc.name ||
        doc.businessName ||
        [doc.firstName, doc.lastName].filter(Boolean).join(" ").trim() ||
        doc.username ||
        doc.email ||
        undefined
      );
    };

    const formatted = notifications.map((notification: any) => ({
      ...notification,
      to:
        notification.to && notification.to.user
          ? {
              ...notification.to,
              displayName: getDisplayName(notification.to.user),
            }
          : notification.to,
      from:
        notification.from && notification.from.user
          ? {
              ...notification.from,
              displayName: getDisplayName(notification.from.user),
            }
          : notification.from,
    }));

    const total = await Notification.countDocuments(matchStage);
    const data = paginationResult(pageNumber, limitNumber, total, formatted);

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          data,
          notifications.length
            ? "Notifications fetched successfully."
            : "No notifications found."
        )
      );
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (
  req: Request & { user?: any },
  res: Response,
  next: NextFunction
) => {
  try {
    const { _id: userId, role } = req.user || {};
    const normalizedRole = normalizeNotificationRole(role);
    const { notificationId, markAll } = req.query;

    if (!userId || !role)
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Missing user information."));

    const userObjectId = new mongoose.Types.ObjectId(userId);

    if (markAll === "true") {
      const result = await Notification.updateMany(
        {
          "to.user": userObjectId,
          status: NotificationStatus.UNREAD,
        },
        { $set: { status: NotificationStatus.READ, readAt: new Date() } }
      );
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { modifiedCount: result.modifiedCount },
            `${result.modifiedCount} notifications marked as read.`
          )
        );
    }

    if (!notificationId)
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Notification ID is required."));

    const updated = await Notification.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(notificationId as string),
        status: { $ne: NotificationStatus.READ },
      },
      { $set: { status: NotificationStatus.READ, readAt: new Date() } },
      { new: true }
    );

    if (!updated)
      return res
        .status(404)
        .json(
          new ApiResponse(404, null, "Notification not found or already read.")
        );

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          updated,
          "Notification marked as read successfully."
        )
      );
  } catch (error) {
    next(error);
  }
};

export const getNotificationStats = async (
  req: Request & { user?: any },
  res: Response,
  next: NextFunction
) => {
  try {
    const { user } = req;
    const targetUserId = user?._id;
    const targetUserRole = normalizeNotificationRole(user?.role);

    if (!targetUserId || !targetUserRole)
      return res
        .status(400)
        .json(new ApiResponse(400, null, "User ID and role are required."));

    const userObjectId = new mongoose.Types.ObjectId(targetUserId);
    const matchStage =
      targetUserRole === UserRole.ADMIN ? {} : { "to.user": userObjectId };

    const stats = await Notification.aggregate([
      { $match: matchStage },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const mapped = stats.reduce(
      (acc, curr) => {
        acc[curr._id] = curr.count;
        acc.total += curr.count;
        return acc;
      },
      { read: 0, unread: 0, deleted: 0, total: 0 }
    );

    return res
      .status(200)
      .json(
        new ApiResponse(200, mapped, "Notification stats fetched successfully.")
      );
  } catch (error) {
    next(error);
  }
};
