import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import { RewardService } from "../../services/reward.service";
import { SpinService } from "../../services/spin.service";
import {
  TransactionSource,
  TransactionType,
} from "../../modals/rewardTransaction.model";
import { RewardTransaction } from "../../modals/rewardTransaction.model";
import { Voucher } from "../../modals/voucher.model";
import Shoutout from "../../modals/shoutout.model";
import {
  RedemptionStatus,
  VoucherRedemption,
} from "../../modals/voucherRedemption.model";
import { getPipeline } from "../../utils/helper";

export class RewardController {
  static async getWallet(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const wallet = await RewardService.getOrCreateWallet(userId);
      return res
        .status(200)
        .json(new ApiResponse(200, wallet, "Wallet fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getWalletSummary(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const wallet = await RewardService.getOrCreateWallet(userId);

      const aggregation = await RewardTransaction.aggregate([
        { $match: { user: userId } },
        {
          $group: {
            _id: "$type",
            total: { $sum: "$coins" },
            count: { $sum: 1 },
          },
        },
      ]);

      const summary = aggregation.reduce(
        (acc: any, row: any) => {
          if (row._id === TransactionType.EARN) acc.earned = row.total;
          if (row._id === TransactionType.SPEND) acc.spent = row.total;
          acc.counts[row._id] = { total: row.total, count: row.count };
          return acc;
        },
        { earned: 0, spent: 0, counts: {} }
      );

      return res.status(200).json(
        new ApiResponse(200, {
          balance: wallet.balanceCoins,
          spinBalance: Number((wallet as any).spinCredits || 0),
          summary,
        })
      );
    } catch (err) {
      next(err);
    }
  }

  static async getTransactions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const query = { ...req.query, user: userId };
      const { pipeline, options } = getPipeline(query);
      const result = await RewardTransaction.aggregate(pipeline, options);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getRecentTransactions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const limit = Math.min(Number(req.query.limit) || 10, 50);
      const txns = await RewardTransaction.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(limit);
      return res
        .status(200)
        .json(new ApiResponse(200, txns, "Recent transactions fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async getSpinStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const status = await SpinService.getSpinStatus(userId);
      return res
        .status(200)
        .json(new ApiResponse(200, status, "Spin status fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async spin(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const result = await SpinService.spin(userId);

      return res.status(200).json(
        new ApiResponse(200, {
          ...result,
        })
      );
    } catch (err) {
      next(err);
    }
  }

  static async refundCheckoutCoins(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const { referenceId, coins, reason } = req.body ?? {};

      const refundCoins = Number(coins);
      if (!referenceId || !Number.isFinite(refundCoins) || refundCoins <= 0) {
        throw new ApiError(
          400,
          "referenceId and positive coins are required for refund",
        );
      }

      const shoutout = await Shoutout.findById(referenceId).lean();
      if (!shoutout) {
        throw new ApiError(404, "Checkout reference not found");
      }

      if (String((shoutout as any).creatorId) !== String(userId)) {
        throw new ApiError(403, "You cannot refund this checkout");
      }

      if ((shoutout as any).paymentStatus === "paid") {
        throw new ApiError(400, "Checkout is already paid");
      }

      const coinDiscountCoins = Number(
        (shoutout as any)?.paymentDetails?.coinDiscountCoins || 0,
      );
      const coinDiscountStatus = (shoutout as any)?.paymentDetails?.coinDiscountStatus;
      if (
        coinDiscountCoins <= 0 ||
        coinDiscountStatus !== "applied" ||
        refundCoins !== coinDiscountCoins
      ) {
        throw new ApiError(400, "No refundable checkout coins found");
      }

      const { wallet, transaction } = await RewardService.adjustBalance(
        {
          userId,
          coins: refundCoins,
          type: TransactionType.REFUND,
          source: TransactionSource.CHECKOUT_REFUND,
          bucket: "spin",
          referenceId: String(referenceId),
          metadata: {
            reason: String(reason || "checkout_failed"),
            referenceId: String(referenceId),
          },
          idempotencyKey: `checkout:${String(referenceId)}:refund`,
        },
        (req as any).mongoSession,
      );

      await Shoutout.findByIdAndUpdate(referenceId, {
        $set: {
          "paymentDetails.coinDiscountStatus": "refunded",
          "paymentDetails.refundedAt": new Date(),
        },
      });

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            wallet,
            transaction,
            refundedCoins: refundCoins,
            referenceId: String(referenceId),
          },
          "Checkout coins refunded",
        ),
      );
    } catch (err) {
      next(err);
    }
  }

  static async redeemVoucher(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const { voucherId } = req.body;
      if (!voucherId) throw new ApiError(400, "voucherId required");

      const session = (req as any).mongoSession;
      const voucher = await Voucher.findById(voucherId).session(
        session || null
      );
      if (!voucher) throw new ApiError(404, "Voucher not found");
      if (voucher.status !== "available")
        throw new ApiError(400, "Voucher not available");

      await RewardService.adjustBalance(
        {
          userId,
          coins: -voucher.costCoins,
          type: TransactionType.SPEND,
          source: TransactionSource.VOUCHER_REDEEM,
          referenceId: voucher._id.toString(),
          metadata: { provider: voucher.provider },
        },
        session
      );

      voucher.status = "issued";
      voucher.user = userId;
      voucher.issuedAt = new Date();
      await voucher.save({ session });

      const redemption = await VoucherRedemption.create(
        [
          {
            user: userId,
            voucher: voucher._id,
            costCoins: voucher.costCoins,
            status: RedemptionStatus.SUCCEEDED,
            providerPayload: { status: "issued", code: voucher.code },
          },
        ],
        { session }
      ).then((r) => r[0]);

      return res.status(200).json(
        new ApiResponse(200, {
          voucherId: voucher._id,
          redemptionId: redemption._id,
          status: redemption.status,
        })
      );
    } catch (err) {
      next(err);
    }
  }

  static async getVouchers(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = new mongoose.Types.ObjectId((req as any).user._id);
      const vouchers = await Voucher.find({ user: userId }).sort({
        createdAt: -1,
      });
      return res
        .status(200)
        .json(new ApiResponse(200, vouchers, "Vouchers fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getVoucherCatalog(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const providers = (req.query.provider as string | undefined)
        ?.split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const query: any = { status: "available", user: { $exists: false } };
      if (providers?.length) query.provider = { $in: providers };

      const items = await Voucher.find(query).sort({ costCoins: 1 });
      return res
        .status(200)
        .json(new ApiResponse(200, items, "Voucher catalog fetched"));
    } catch (err) {
      next(err);
    }
  }
}
