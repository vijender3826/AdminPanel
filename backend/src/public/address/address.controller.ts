import mongoose from "mongoose";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { UserAddress } from "../../modals/address.model";
import { Request, Response, NextFunction } from "express";
import { CommonService } from "../../services/common.services";

const addressService = new CommonService(UserAddress);

export class AddressController {
  static async createAddress(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user._id;
      const payload = { ...req.body, user: userId };

      const result = await addressService.create(payload);
      if (!result) {
        return res
          .status(400)
          .json(new ApiError(400, "Failed to create Address"));
      }
      return res
        .status(201)
        .json(new ApiResponse(201, result, "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAllAddresses(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user._id;
      const role = (req as any).user.role;

      const filter =
        role === "admin" ? {} : { user: new mongoose.Types.ObjectId(userId) };

      const pipeline = [
        { $match: filter },
        {
          $lookup: {
            from: "cities",
            localField: "city",
            foreignField: "_id",
            as: "city",
          },
        },
        { $unwind: { path: "$city", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "states",
            localField: "state",
            foreignField: "_id",
            as: "state",
          },
        },
        { $unwind: { path: "$state", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "countries",
            localField: "country",
            foreignField: "_id",
            as: "country",
          },
        },
        { $unwind: { path: "$country", preserveNullAndEmptyArrays: true } },
      ];

      const result = await addressService.getAll(
        {
          ...req.query,
          ...(role === "admin" ? {} : { user: userId }),
        },
        pipeline
      );
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAddressById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await addressService.getById(req.params.id);
      if (!result)
        return res.status(404).json(new ApiError(404, "Address not found"));

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateAddressById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await addressService.updateById(req.params.id, req.body);
      if (!result)
        return res
          .status(404)
          .json(new ApiError(404, "Failed to update Address"));

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteAddressById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user._id;
      const role = (req as any).user.role;

      const result = await addressService.deleteById(
        role === "admin" ? req.params.id : userId
      );

      if (!result)
        return res
          .status(404)
          .json(new ApiError(404, "Failed to delete Address"));

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
