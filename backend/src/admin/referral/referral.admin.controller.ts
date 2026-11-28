import { Request, Response, NextFunction } from "express";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import { ReferralCode, ReferralEvent } from "../../modals/referral.model";
import { CommonService } from "../../services/common.services";
import { PlatformPricingSettingsService } from "../../services/platformPricingSettings.service";

const codeService = new CommonService(ReferralCode);
const eventService = new CommonService(ReferralEvent);

export class ReferralAdminController {
  static async listCodes(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await codeService.getAll(req.query, [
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
            code: 1,
            user: 1,
            createdAt: 1,
            email: "$userData.email",
          },
        },
      ]);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Referral codes fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async listEvents(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await eventService.getAll(req.query, [
        {
          $lookup: {
            from: "users",
            localField: "referrer",
            foreignField: "_id",
            as: "referrerData",
          },
        },
        { $unwind: { path: "$referrerData", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "users",
            localField: "referred",
            foreignField: "_id",
            as: "referredData",
          },
        },
        { $unwind: { path: "$referredData", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            referrer: 1,
            referred: 1,
            code: 1,
            bonusCoins: 1,
            createdAt: 1,
            referrerEmail: "$referrerData.email",
            referredEmail: "$referredData.email",
          },
        },
      ]);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Referral events fetched"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get current wallet coin-to-money conversion settings
   * Shows the current exchange rate and related configurations
   */
  static async getWalletSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const snapshot = PlatformPricingSettingsService.getSnapshot();
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            coinToMoneyRate: snapshot.spin.coinToMoneyRate,
            minimumCoinsToConvert: snapshot.spin.minimumCoinsToConvert,
            currency: snapshot.currency,
            conversionExample: {
              coins: 100,
              moneyReceived: 100 * snapshot.spin.coinToMoneyRate,
              currency: snapshot.currency,
            },
          },
          "Wallet conversion settings fetched"
        )
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update wallet coin-to-money conversion settings
   * Allows admin to change the exchange rate
   * Changes apply to all future conversions
   */
  static async updateWalletSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const { coinToMoneyRate, minimumCoinsToConvert } = req.body;
      const payload: Record<string, number> = {};

      // Validate inputs
      if (coinToMoneyRate !== undefined) {
        const rate = Number(coinToMoneyRate);
        if (!Number.isFinite(rate) || rate <= 0) {
          throw new ApiError(400, "Coin to money rate must be a positive number");
        }
        payload.coinToMoneyRate = rate;
      }

      if (minimumCoinsToConvert !== undefined) {
        const minimum = Number(minimumCoinsToConvert);
        if (!Number.isFinite(minimum) || minimum <= 0) {
          throw new ApiError(400, "Minimum coins to convert must be a positive number");
        }
        payload.minimumCoinsToConvert = minimum;
      }

      const current = PlatformPricingSettingsService.getSnapshot();
      const updated = await PlatformPricingSettingsService.upsertSettings({
        ...current,
        spin: {
          ...current.spin,
          ...payload,
        },
      });

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            coinToMoneyRate: updated.spin.coinToMoneyRate,
            minimumCoinsToConvert: updated.spin.minimumCoinsToConvert,
            currency: updated.currency,
            conversionExample: {
              coins: 100,
              moneyReceived: 100 * updated.spin.coinToMoneyRate,
              currency: updated.currency,
            },
            message: "Settings updated for all future conversions",
          },
          "Wallet conversion settings updated successfully"
        )
      );
    } catch (err) {
      next(err);
    }
  }
}
