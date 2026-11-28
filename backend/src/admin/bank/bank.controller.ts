import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { Bank } from "../../modals/bank.model";
import { NextFunction, Request, Response } from "express";
import { CommonService } from "../../services/common.services";

const BankService = new CommonService(Bank);

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export class BankController {
  static async createBank(req: Request, res: Response, next: NextFunction) {
    try {
      const name = String(req.body?.name || "").trim();
      if (!name) {
        return res.status(400).json(new ApiError(400, "Bank name is required"));
      }

      const exists = await Bank.findOne({
        name: new RegExp(`^${escapeRegExp(name)}$`, "i"),
      });
      if (exists) {
        return res.status(409).json(new ApiError(409, "Bank name already exists"));
      }

      const result = await BankService.create({
        ...req.body,
        name,
      });

      return res
        .status(201)
        .json(new ApiResponse(201, result, "Bank created successfully"));
    } catch (err) {
      if ((err as any)?.code === 11000) {
        return res
          .status(409)
          .json(new ApiError(409, "Bank name already exists"));
      }
      next(err);
    }
  }

  static async getAllBanks(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BankService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Banks fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getPublicBanks(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const banks = await Bank.find({ isActive: true })
        .select("_id name isActive")
        .sort({ name: 1 })
        .lean();

      return res
        .status(200)
        .json(new ApiResponse(200, banks, "Banks fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getBankById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BankService.getById(req.params.id, false);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Bank fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateBankById(req: Request, res: Response, next: NextFunction) {
    try {
      const name = req.body?.name !== undefined ? String(req.body.name).trim() : undefined;
      if (name === "") {
        return res.status(400).json(new ApiError(400, "Bank name cannot be empty"));
      }

      if (name) {
        const exists = await Bank.findOne({
          name: new RegExp(`^${escapeRegExp(name)}$`, "i"),
          _id: { $ne: req.params.id },
        });
        if (exists) {
          return res.status(409).json(new ApiError(409, "Bank name already exists"));
        }
      }

      const result = await BankService.updateById(req.params.id, {
        ...req.body,
        ...(name ? { name } : {}),
      });

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Bank updated successfully"));
    } catch (err) {
      if ((err as any)?.code === 11000) {
        return res
          .status(409)
          .json(new ApiError(409, "Bank name already exists"));
      }
      next(err);
    }
  }

  static async deleteBankById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BankService.deleteById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Bank deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
