import ApiError from "../../utils/ApiError";
import { Offer } from "../../modals/offer.model";
import ApiResponse from "../../utils/ApiResponse";
import { NextFunction, Request, Response } from "express";
import { CommonService } from "../../services/common.services";

const OfferService = new CommonService(Offer);

export class OfferController {
  static async createOffer(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await OfferService.create(req.body);
      if (!result) {
        return res
          .status(400)
          .json(new ApiError(400, "Failed to create offer"));
      }
      return res
        .status(201)
        .json(new ApiResponse(201, result, "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAllOffers(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await OfferService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getOfferById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await OfferService.getById(req.params.id, false);
      if (!result) {
        return res.status(404).json(new ApiError(404, "Offer not found"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateOfferById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await OfferService.updateById(req.params.id, req.body);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to update offer"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteOfferById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await OfferService.deleteById(req.params.id);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to delete offer"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
