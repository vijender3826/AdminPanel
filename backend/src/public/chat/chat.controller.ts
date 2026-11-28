import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { ChatService } from "../../services/chat.service";

export class ChatController {
  static async uploadAttachment(req: Request, res: Response, next: NextFunction) {
    try {
      const files = (req.body as any)?.files || [];
      const normalized = Array.isArray(files) ? files : [files].filter(Boolean);

      if (normalized.length === 0) {
        return res
          .status(400)
          .json(new ApiError(400, "No chat attachment uploaded"));
      }

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            files: normalized,
          },
          "Attachment uploaded successfully",
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  static async adminConversationList(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const page = Number(req.query.page ?? 1) || 1;
      const limit = Number(req.query.limit ?? 20) || 20;
      const search = (req.query.search ?? "").toString();
      const result = await ChatService.getAdminConversationSummaries(
        page,
        limit,
        search
      );

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Chat conversations fetched successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async adminConversationMessages(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userIdA = req.params.userIdA;
      const userIdB = req.params.userIdB;

      if (!userIdA || !userIdB) {
        return res.status(400).json(new ApiError(400, "Two user IDs are required"));
      }

      const limit = Math.min(Number(req.query.limit ?? 50) || 50, 100);
      const before = (req.query.before ?? "").toString().trim() || undefined;

      const messages = await ChatService.getAdminMessagesBetween(
        userIdA,
        userIdB,
        limit,
        before
      );

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result: messages,
            count: messages.length,
            hasMore: messages.length === limit,
            userIdA,
            userIdB,
          },
          "Thread messages fetched successfully"
        )
      );
    } catch (error) {
      next(error);
    }
  }
}
