import mongoose from "mongoose";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { Request, Response, NextFunction } from "express";
import PayoutRequest from "../../modals/payoutRequest.model";
import { PaymentService } from "../../services/payment.service";

export class PaymentsController {
  static async withdraw(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const amount = Number(req.body?.amount || 0);
      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json(new ApiError(400, "amount must be > 0"));
      }

      const payout = await PaymentService.createPayoutRequest(
        new mongoose.Types.ObjectId(userId),
        amount,
        { method: req.body?.method, destination: req.body?.destination }
      );

      return res
        .status(200)
        .json(
          new ApiResponse(200, payout, "Withdrawal requested, pending payout")
        );
    } catch (error) {
      next(error);
    }
  }

  static async wallet(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const wallet = await PaymentService.getOrCreateWallet(
        new mongoose.Types.ObjectId(userId)
      );
      return res
        .status(200)
        .json(new ApiResponse(200, wallet, "Wallet fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async adminList(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as string | undefined;
      const filter: any = {};
      if (status) filter.status = status;
      const payouts = await PayoutRequest.find(filter)
        .populate("userId", "firstName lastName email")
        .sort({ createdAt: -1 });
      return res
        .status(200)
        .json(new ApiResponse(200, payouts, "Payouts fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async adminUpdate(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const status = String(req.body.status || "").toLowerCase();
      const notes = req.body.notes as string | undefined;
      const allowed = ["in_progress", "pending", "approved", "completed", "rejected"];
      if (!allowed.includes(status)) {
        return res.status(400).json(new ApiError(400, "Invalid status"));
      }
      const payout = await PaymentService.updatePayoutStatus(
        id,
        status as any,
        notes
      );
      return res
        .status(200)
        .json(new ApiResponse(200, payout, "Payout status updated"));
    } catch (error) {
      next(error);
    }
  }
}
