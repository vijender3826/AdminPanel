import mongoose from "mongoose";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { Voucher } from "../../modals/voucher.model";
import { GameRound } from "../../modals/gameRound.model";
import PayoutRequest from "../../modals/payoutRequest.model";
import { Request, Response, NextFunction } from "express";
import { RewardService } from "../../services/reward.service";
import { RewardWallet } from "../../modals/rewardWallet.model";
import { RewardTransaction } from "../../modals/rewardTransaction.model";
import { VoucherRedemption } from "../../modals/voucherRedemption.model";
import {
  TransactionType,
  TransactionSource,
} from "../../modals/rewardTransaction.model";
import { CommonService } from "../../services/common.services";
import { PipelineStage } from "mongoose";
import { PaymentService } from "../../services/payment.service";

const voucherService = new CommonService(Voucher);
const walletService = new CommonService(RewardWallet);
const gameRoundService = new CommonService(GameRound);
const redemptionService = new CommonService(VoucherRedemption);
const transactionService = new CommonService(RewardTransaction);
const withdrawalService = new CommonService(PayoutRequest);

export class RewardAdminController {
  static async listWallets(req: Request, res: Response, next: NextFunction) {
    try {
      const pipeline = [
        {
          $lookup: {
            from: "users",
            localField: "user",
            foreignField: "_id",
            as: "userData",
          },
        },
        { $unwind: { path: "$userData", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            user: 1,
            balanceCoins: 1,
            lifetimeEarned: 1,
            lifetimeRedeemed: 1,
            status: 1,
            createdAt: 1,
            updatedAt: 1,
            userName: {
              $concat: ["$userData.firstName", " ", "$userData.lastName"],
            },
            userEmail: "$userData.email",
          },
        },
      ];
      const result = await walletService.getAll(req.query, pipeline);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async adjustWallet(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, coins, reason } = req.body;
      if (!userId || !coins)
        throw new ApiError(400, "userId and coins are required");
      const { wallet, transaction } = await RewardService.adjustBalance(
        {
          userId: new mongoose.Types.ObjectId(userId),
          coins: Number(coins),
          type: coins > 0 ? TransactionType.ADJUST : TransactionType.SPEND,
          source: TransactionSource.MANUAL,
          metadata: { reason },
        },
        (req as any).mongoSession
      );
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { wallet, transaction },
            "Wallet updated successfully"
          )
        );
    } catch (err) {
      next(err);
    }
  }

  static async listTransactions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await transactionService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async listGameRounds(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await gameRoundService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async manageVouchers(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await voucherService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async createVoucher(req: Request, res: Response, next: NextFunction) {
    try {
      const voucher = await Voucher.create(req.body);
      return res
        .status(201)
        .json(new ApiResponse(201, voucher, "Voucher created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateVoucher(req: Request, res: Response, next: NextFunction) {
    try {
      const voucher = await Voucher.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
      });
      if (!voucher) throw new ApiError(404, "Voucher not found");
      return res
        .status(200)
        .json(new ApiResponse(200, voucher, "Voucher updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteVoucher(req: Request, res: Response, next: NextFunction) {
    try {
      const voucher = await Voucher.findByIdAndDelete(req.params.id);
      if (!voucher) throw new ApiError(404, "Voucher not found");
      return res
        .status(200)
        .json(new ApiResponse(200, voucher, "Voucher deleted successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async listRedemptions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await redemptionService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async overview(req: Request, res: Response, next: NextFunction) {
    try {
      const now = new Date();
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(now.getDate() - 30);
      const fourteenDaysAgo = new Date(now);
      fourteenDaysAgo.setDate(now.getDate() - 14);

      const [totals] = await RewardTransaction.aggregate([
        {
          $group: {
            _id: null,
            totalCoinsAwarded: {
              $sum: {
                $cond: [{ $gt: ["$coins", 0] }, "$coins", 0],
              },
            },
            totalCoinsSpent: {
              $sum: {
                $cond: [{ $lt: ["$coins", 0] }, { $abs: "$coins" }, 0],
              },
            },
          },
        },
      ]);

      const [activePlayers] = await GameRound.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        { $group: { _id: "$user" } },
        { $count: "count" },
      ]);

      const topGames = await GameRound.aggregate([
        {
          $group: {
            _id: "$gameType",
            plays: { $sum: 1 },
            coins: { $sum: "$prizeCoins" },
          },
        },
        { $sort: { plays: -1 } },
        { $limit: 5 },
      ]);

      const topEarners = await RewardTransaction.aggregate([
        { $match: { coins: { $gt: 0 } } },
        {
          $group: {
            _id: "$user",
            coins: { $sum: "$coins" },
          },
        },
        { $sort: { coins: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            coins: 1,
            userName: {
              $concat: ["$user.firstName", " ", "$user.lastName"],
            },
          },
        },
      ]);

      const voucherSummary = await Voucher.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]);

      const engagementTrend = await GameRound.aggregate([
        { $match: { createdAt: { $gte: fourteenDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            plays: { $sum: 1 },
            coins: { $sum: "$prizeCoins" },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      const coinFlowTrend = await RewardTransaction.aggregate([
        { $match: { createdAt: { $gte: fourteenDaysAgo } } },
        {
          $project: {
            createdAt: 1,
            awarded: {
              $cond: [{ $gt: ["$coins", 0] }, "$coins", 0],
            },
            spent: {
              $cond: [{ $lt: ["$coins", 0] }, { $abs: "$coins" }, 0],
            },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            awarded: { $sum: "$awarded" },
            spent: { $sum: "$spent" },
          },
        },
        { $sort: { _id: 1 } },
      ] as PipelineStage[]);

      return res.status(200).json(
        new ApiResponse(200, {
          totals: {
            totalCoinsAwarded: totals?.totalCoinsAwarded || 0,
            totalCoinsSpent: totals?.totalCoinsSpent || 0,
          },
          activePlayers: activePlayers?.count || 0,
          topGames,
          topEarners,
          voucherSummary,
          engagementTrend,
          coinFlowTrend,
        })
      );
    } catch (err) {
      next(err);
    }
  }

  static async listWithdrawals(req: Request, res: Response, next: NextFunction) {
    try {
      const pipeline: PipelineStage[] = [
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            amount: 1,
            currency: 1,
            status: 1,
            method: 1,
            destination: 1,
            notes: 1,
            processedAt: 1,
            paymentReference: 1,
            transactionId: 1,
            meta: 1,
            createdAt: 1,
            updatedAt: 1,
            userId: 1,
            userName: {
              $concat: ["$user.firstName", " ", "$user.lastName"],
            },
            userEmail: "$user.email",
            userMobile: "$user.mobile",
            bankName: "$user.bankDetails.bankName",
            accountHolderName: "$user.bankDetails.accountHolderName",
            accountNumber: "$user.bankDetails.accountNumber",
            ifscCode: "$user.bankDetails.ifscCode",
            branchName: "$user.bankDetails.branchName",
            branchLocation: "$user.bankDetails.branchLocation",
            upiId: "$user.bankDetails.upiId",
          },
        },
      ];

      const result = await withdrawalService.getAll(req.query, pipeline);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Withdrawal requests fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getWithdrawalById(req: Request, res: Response, next: NextFunction) {
    try {
      const payout = await PayoutRequest.findById(req.params.id).populate(
        "userId",
        "firstName lastName email mobile bankDetails"
      );

      if (!payout) {
        throw new ApiError(404, "Withdrawal request not found");
      }

      return res
        .status(200)
        .json(new ApiResponse(200, payout, "Withdrawal request fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateWithdrawal(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const status = String(req.body.status || "").toLowerCase();
      const notes = req.body.notes as string | undefined;
      const method = req.body.method as "razorpay" | "stripe" | "bank" | undefined;
      const destination = req.body.destination as string | undefined;
      const paymentReference = req.body.paymentReference as string | undefined;
      const transactionId = req.body.transactionId as string | undefined;

      const allowed = ["in_progress", "pending", "approved", "completed", "rejected"];
      if (!allowed.includes(status)) {
        throw new ApiError(400, "Invalid status");
      }

      const payout = await PaymentService.updatePayoutStatus(
        id,
        status as any,
        notes,
        {
          destination,
          method,
          paymentReference,
          transactionId,
          processedBy: new mongoose.Types.ObjectId((req as any).user?._id),
        }
      );

      return res
        .status(200)
        .json(new ApiResponse(200, payout, "Withdrawal request updated successfully"));
    } catch (err) {
      next(err);
    }
  }
}
