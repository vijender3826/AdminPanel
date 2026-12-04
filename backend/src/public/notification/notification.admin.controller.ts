import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { Notification, NotificationType } from "../../modals/notification.model";
import { BroadcastAudience, sendAdminBroadcast } from "../../services/accountEvents.service";

const parseIds = (input: any): string[] => {
  if (!input) return [];
  if (Array.isArray(input)) return input.map(String);
  const raw = String(input).trim();
  if (raw.startsWith("[")) {
    try {
      return (JSON.parse(raw) as any[]).map(String);
    } catch {
      return [];
    }
  }
  return raw.split(",").map((v) => v.trim()).filter(Boolean);
};

/** Image either uploaded with the request (s3UploaderMiddleware -> [{url}]) or given as a URL. */
const resolveImage = (body: any): string | undefined => {
  const uploaded = body?.image;
  if (Array.isArray(uploaded) && uploaded[0]?.url) return uploaded[0].url;
  const url = String(body?.imageUrl || (typeof uploaded === "string" ? uploaded : "") || "").trim();
  if (!url) return undefined;
  return /^https?:\/\//i.test(url) ? url : undefined;
};

export const NotificationAdminController = {
  /**
   * POST /api/notifications/admin/send   (multipart or JSON)
   * { title, message, audience: all|role|users, role?, userIds?, image (file) | imageUrl }
   */
  async send(req: Request, res: Response, next: NextFunction) {
    try {
      const title = String(req.body?.title || "").trim();
      const message = String(req.body?.message || "").trim();
      const audience = String(req.body?.audience || "all").trim() as BroadcastAudience;
      if (!title || !message) {
        return res.status(400).json(new ApiError(400, "Title and message are required"));
      }
      if (!["all", "role", "users"].includes(audience)) {
        return res.status(400).json(new ApiError(400, "audience must be all, role or users"));
      }
      const adminId = String((req as any).user?._id || "");
      const result = await sendAdminBroadcast({
        title,
        message,
        image: resolveImage(req.body),
        audience,
        role: req.body?.role ? String(req.body.role) : undefined,
        userIds: parseIds(req.body?.userIds),
        adminId,
      });
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            result,
            `Notification sent to ${result.recipients} user(s) (${result.pushed} push deliveries)`,
          ),
        );
    } catch (error: any) {
      if (error?.message && !error?.statusCode) {
        return res.status(400).json(new ApiError(400, error.message));
      }
      next(error);
    }
  },

  /** GET /api/notifications/admin/broadcasts?page&limit — history of custom notifications. */
  async history(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Math.max(parseInt(String(req.query.page || 1), 10) || 1, 1);
      const limit = Math.min(Math.max(parseInt(String(req.query.limit || 10), 10) || 10, 1), 100);
      const match = { type: NotificationType.ADMIN_BROADCAST, broadcastId: { $exists: true } };
      const [rows, totalAgg] = await Promise.all([
        Notification.aggregate([
          { $match: match },
          {
            $group: {
              _id: "$broadcastId",
              title: { $first: "$title" },
              message: { $first: "$message" },
              image: { $first: "$image" },
              createdAt: { $min: "$createdAt" },
              recipients: { $sum: 1 },
              read: { $sum: { $cond: [{ $eq: ["$status", "read"] }, 1, 0] } },
              roles: { $addToSet: "$to.role" },
            },
          },
          { $sort: { createdAt: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
        ]),
        Notification.aggregate([{ $match: match }, { $group: { _id: "$broadcastId" } }, { $count: "n" }]),
      ]);
      const totalItems = totalAgg[0]?.n || 0;
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result: rows,
            pagination: {
              totalItems,
              currentPage: page,
              itemsPerPage: limit,
              totalPages: Math.max(Math.ceil(totalItems / limit), 1),
            },
          },
          "Broadcast history fetched",
        ),
      );
    } catch (error) {
      next(error);
    }
  },
};
