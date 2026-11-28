import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { CommonService } from "../../services/common.services";
import { Message } from "../../modals/message.model";

const messageService = new CommonService(Message);

export class MessageController {
  static async createMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await messageService.create(req.body);
      if (!result) return res.status(400).json(new ApiError(400, "Failed to create Message"));
      return res.status(201).json(new ApiResponse(201, result, "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAllMessages(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await messageService.getAll(req.query);
      return res.status(200).json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getMessageById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await messageService.getById(req.params.id);
      if (!result) return res.status(404).json(new ApiError(404, "Message not found"));
      return res.status(200).json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateMessageById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await messageService.updateById(req.params.id, req.body);
      if (!result) return res.status(404).json(new ApiError(404, "Failed to update Message"));
      return res.status(200).json(new ApiResponse(200, result, "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteMessageById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await messageService.deleteById(req.params.id);
      if (!result) return res.status(404).json(new ApiError(404, "Failed to delete Message"));
      return res.status(200).json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
