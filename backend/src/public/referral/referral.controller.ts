import { Request, Response, NextFunction } from "express";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import { ReferralCode, ReferralEvent } from "../../modals/referral.model";
import { RewardService } from "../../services/reward.service";
import { TransactionSource, TransactionType } from "../../modals/rewardTransaction.model";
import mongoose from "mongoose";

const generateCode = (len = 8) =>
  Math.random().toString(36).substring(2, 2 + len).toUpperCase();

export class ReferralController {
  static async myCode(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) throw new ApiError(401, "Unauthorized");

      let codeDoc = await ReferralCode.findOne({ user: userId });
      if (!codeDoc) {
        let unique = "";
        do {
          unique = generateCode();
        } while (await ReferralCode.findOne({ code: unique }));
        codeDoc = await ReferralCode.create({ user: userId, code: unique });
      }

      return res
        .status(200)
        .json(new ApiResponse(200, codeDoc, "Referral code ready"));
    } catch (err) {
      next(err);
    }
  }

  static async applyCode(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) throw new ApiError(401, "Unauthorized");
      const { code } = req.body;
      if (!code) throw new ApiError(400, "code is required");

      const codeDoc = await ReferralCode.findOne({ code });
      if (!codeDoc) throw new ApiError(404, "Invalid referral code");
      if (String(codeDoc.user) === String(userId))
        throw new ApiError(400, "You cannot use your own code");

      const session = (req as any).mongoSession;
      const bonus = 100; // coins bonus

      // Reward referrer
      await RewardService.adjustBalance(
        {
          userId: new mongoose.Types.ObjectId(codeDoc.user),
          coins: bonus,
          type: TransactionType.EARN,
          source: TransactionSource.MANUAL,
          metadata: { reason: "referral_bonus", referred: userId },
        },
        session
      );

      // Reward referred user
      await RewardService.adjustBalance(
        {
          userId: new mongoose.Types.ObjectId(userId),
          coins: bonus,
          type: TransactionType.EARN,
          source: TransactionSource.MANUAL,
          metadata: { reason: "referral_signup_bonus", code },
        },
        session
      );

      await ReferralEvent.create(
        [
          {
            referrer: codeDoc.user,
            referred: userId,
            code,
            bonusCoins: bonus,
          },
        ],
        { session }
      );

      return res
        .status(200)
        .json(new ApiResponse(200, { bonus }, "Referral applied"));
    } catch (err) {
      next(err);
    }
  }

  static async history(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) throw new ApiError(401, "Unauthorized");
      const events = await ReferralEvent.find({ referrer: userId })
        .populate("referred", "firstName lastName email mobile username status createdAt")
        .sort({ createdAt: -1 })
        .lean();
      return res
        .status(200)
        .json(new ApiResponse(200, events, "Referral history fetched"));
    } catch (err) {
      next(err);
    }
  }
}
