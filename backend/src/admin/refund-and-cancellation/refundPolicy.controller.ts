import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { CommonService } from "../../services/common.services";
import RefundPolicy from "../../modals/refundPolicy.model";
import {
  normalizePolicyPayload,
  normalizePolicyRecord,
} from "../policy/policy.utils";

const refundService = new CommonService(RefundPolicy);

export class RefundPolicyController {
  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const existingPolicy = await RefundPolicy.findOne({});
      if (existingPolicy) {
        return res
          .status(409)
          .json(new ApiError(409, "Refund policy already exists. Update the existing record instead."));
      }

      const result = await refundService.create(normalizePolicyPayload(req.body));
      if (!result) {
        return res
          .status(400)
          .json(new ApiError(400, "Failed to create refund policy"));
      }
      return res
        .status(201)
        .json(new ApiResponse(201, normalizePolicyRecord(result), "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await refundService.getAll(req.query);
      if (result?.result && Array.isArray(result.result)) {
        result.result = result.result.map(normalizePolicyRecord);
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = normalizePolicyRecord(
        await refundService.getById(req.params.id, false)
      );
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Refund policy not found"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await refundService.updateById(
        req.params.id,
        normalizePolicyPayload(req.body)
      );
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to update refund policy"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, normalizePolicyRecord(result), "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await refundService.deleteById(req.params.id);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to delete refund policy"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
