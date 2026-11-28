import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { CommonService } from "../../services/common.services";
import TermsAndConditions from "../../modals/termsAndConditions.model";
import {
  normalizePolicyPayload,
  normalizePolicyRecord,
} from "../policy/policy.utils";

const termsService = new CommonService(TermsAndConditions);

export class TermsAndConditionsController {
  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const existingPolicy = await TermsAndConditions.findOne({});
      if (existingPolicy) {
        return res
          .status(409)
          .json(new ApiError(409, "Terms and conditions already exists. Update the existing record instead."));
      }

      const result = await termsService.create(normalizePolicyPayload(req.body));
      if (!result) {
        return res
          .status(400)
          .json(new ApiError(400, "Failed to create terms and conditions"));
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
      const result = await termsService.getAll(req.query);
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
        await termsService.getById(req.params.id, false)
      );
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Terms and conditions not found"));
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
      const result = await termsService.updateById(
        req.params.id,
        normalizePolicyPayload(req.body)
      );
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to update terms and conditions"));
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
      const result = await termsService.deleteById(req.params.id);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to delete terms and conditions"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
