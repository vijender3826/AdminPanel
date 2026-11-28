import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { PlatformPricingSettingsService } from "../../services/platformPricingSettings.service";
import { PlatformPricingSettings } from "../../modals/platformPricingSettings.model";

export class PlatformPricingController {
  static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const snapshot = PlatformPricingSettingsService.getSnapshot();
      
      // Also fetch full document to get subscription and notificationPage settings
      const fullDoc = await PlatformPricingSettings.findOne({ key: "global" }).lean() as any;

      const previewVoice = PlatformPricingSettingsService.calculateShoutoutBreakdown(
        snapshot.shoutout.voiceAmount,
      );
      const previewVideo = PlatformPricingSettingsService.calculateShoutoutBreakdown(
        snapshot.shoutout.videoAmount,
      );
      const previewText = PlatformPricingSettingsService.calculateShoutoutBreakdown(
        snapshot.shoutout.textAmount,
      );
      const campaignPreview = PlatformPricingSettingsService.calculateCampaignCommission(
        10000,
      );
      const spinPreview = {
        dailySpinLimit: snapshot.spin.dailySpinLimit,
        coinToMoneyRate: snapshot.spin.coinToMoneyRate,
        minimumCoinsToConvert: snapshot.spin.minimumCoinsToConvert,
        wheelSegments: snapshot.spin.wheelSegments,
      };

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            ...snapshot,
            subscription: fullDoc?.subscription ?? { enabled: true },
            notificationPage: fullDoc?.notificationPage ?? { enabled: true },
            previews: {
              shoutout: {
                voice: previewVoice,
                video: previewVideo,
                text: previewText,
              },
              campaign: {
                baseAmount: campaignPreview.baseAmount,
                commission: campaignPreview.platformFee,
                totalAmount: campaignPreview.totalAmount,
              },
              spin: spinPreview,
            },
          },
          "Platform pricing settings fetched",
        ),
      );
    } catch (err) {
      next(err);
    }
  }

  static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = req.body ?? {};

      const shoutout = payload.shoutout ?? {};
      const campaign = payload.campaign ?? {};
      const gst = payload.gst ?? {};
      const spin = payload.spin ?? {};
      const profileAccess = payload.profileAccess ?? {};
      const subscription = payload.subscription ?? {};
      const notificationPage = payload.notificationPage ?? {};

      const normalizeNumber = (value: unknown, field: string) => {
        const num = typeof value === "number" ? value : Number(value);
        if (!Number.isFinite(num) || num < 0) {
          throw new ApiError(400, `${field} must be a non-negative number`);
        }
        return num;
      };

      const normalizeMode = (value: unknown, field: string) => {
        const mode = String(value ?? "").trim().toLowerCase();
        if (!["percentage", "fixed"].includes(mode)) {
          throw new ApiError(400, `${field} must be percentage or fixed`);
        }
        return mode as "percentage" | "fixed";
      };

      const normalizeSpinSegment = (value: any, index: number) => {
        if (!value || typeof value !== "object") {
          throw new ApiError(400, `Spin segment ${index + 1} is invalid`);
        }

        const label = String(value.label ?? "").trim();
        const color = String(value.color ?? "").trim();
        const coins = normalizeNumber(value.coins, `Spin segment ${index + 1} coins`);

        if (!label) {
          throw new ApiError(400, `Spin segment ${index + 1} label is required`);
        }

        if (!color) {
          throw new ApiError(400, `Spin segment ${index + 1} color is required`);
        }

        return {
          label,
          coins,
          color,
        };
      };

      const normalizedPayload = {
        currency: String(payload.currency || "INR").trim() || "INR",
        gst: {
          percentage: normalizeNumber(gst.percentage ?? 18, "GST percentage"),
        },
        shoutout: {
          feeMode: normalizeMode(shoutout.feeMode, "Shoutout fee mode"),
          feeValue: normalizeNumber(shoutout.feeValue, "Shoutout fee value"),
          feeRules: shoutout.feeRules,
          voiceAmount: normalizeNumber(
            shoutout.voiceAmount,
            "Shoutout voice amount",
          ),
          videoAmount: normalizeNumber(
            shoutout.videoAmount,
            "Shoutout video amount",
          ),
          textAmount: normalizeNumber(
            shoutout.textAmount,
            "Shoutout text amount",
          ),
        },
        campaign: {
          feeMode: normalizeMode(campaign.feeMode, "Campaign fee mode"),
          feeValue: normalizeNumber(campaign.feeValue, "Campaign fee value"),
          feeRules: campaign.feeRules,
        },
        spin: {
          dailySpinLimit: normalizeNumber(
            spin.dailySpinLimit ?? 1,
            "Daily spin limit",
          ),
          coinToMoneyRate: normalizeNumber(
            spin.coinToMoneyRate ?? 0.1,
            "Coin to money rate",
          ),
          minimumCoinsToConvert: normalizeNumber(
            spin.minimumCoinsToConvert ?? 100,
            "Minimum coins to convert",
          ),
          wheelSegments: Array.isArray(spin.wheelSegments)
            ? spin.wheelSegments.map((segment: any, index: number) =>
                normalizeSpinSegment(segment, index),
              )
            : [],
        },
        profileAccess: {
          videographerUnlockCoins: normalizeNumber(
            profileAccess.videographerUnlockCoins ?? 50,
            "Videographer profile unlock coins",
          ),
        },
        notificationPage: {
          enabled: typeof notificationPage.enabled === "boolean" ? notificationPage.enabled : true,
        },
        subscription: {
          enabled: typeof subscription.enabled === "boolean" ? subscription.enabled : true,
        },
      };

      if (normalizedPayload.shoutout.feeMode === "percentage" && normalizedPayload.shoutout.feeValue > 100) {
        throw new ApiError(400, "Shoutout percentage fee cannot exceed 100%");
      }

      if (normalizedPayload.campaign.feeMode === "percentage" && normalizedPayload.campaign.feeValue > 100) {
        throw new ApiError(400, "Campaign percentage fee cannot exceed 100%");
      }

      if (normalizedPayload.gst.percentage > 100) {
        throw new ApiError(400, "GST percentage cannot exceed 100%");
      }

      if (normalizedPayload.spin.dailySpinLimit < 1) {
        throw new ApiError(400, "Daily spin limit must be at least 1");
      }

      if (normalizedPayload.spin.coinToMoneyRate <= 0) {
        throw new ApiError(400, "Coin to money rate must be greater than 0");
      }

      if (normalizedPayload.spin.minimumCoinsToConvert < 1) {
        throw new ApiError(400, "Minimum coins to convert must be at least 1");
      }

      if (normalizedPayload.profileAccess.videographerUnlockCoins < 0) {
        throw new ApiError(400, "Videographer profile unlock coins must be at least 0");
      }

      if (normalizedPayload.spin.wheelSegments.length !== 8) {
        throw new ApiError(400, "Spin wheel must have exactly 8 segments");
      }

      const updated = await PlatformPricingSettingsService.upsertSettings(
        normalizedPayload,
        (req as any).user?._id?.toString?.(),
      );

      return res.status(200).json(
        new ApiResponse(200, updated, "Platform pricing settings updated"),
      );
    } catch (err) {
      next(err);
    }
  }
}
