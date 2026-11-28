import mongoose from "mongoose";
import ApiError from "../../utils/ApiError";
import Brand from "../../modals/brand.model";
import ApiResponse from "../../utils/ApiResponse";
import Shipping from "../../modals/shipping.model";
import { AdminRole } from "../../modals/admin.model";
import Influencer from "../../modals/influencer.model";
import Videographer from "../../modals/videographer.model";
import { Campaign, UserRole } from "../../modals/campaign.model";
import { User } from "../../modals/user.model";
import Wallet from "../../modals/wallet.model";
import { Request, Response, NextFunction } from "express";
import { ShiprocketService } from "../../config/shiprocket";
import { RazorpayService } from "../../config/razorpay";
import AffiliateCode from "../../modals/affiliateCode.model";
import { CommonService } from "../../services/common.services";
import { PaymentService } from "../../services/payment.service";
import { CampaignAssignment } from "../../modals/campaignAssignment.model";
import { CampaignPaymentService } from "../../services/campaignPayment.service";
import { CampaignPaymentOrder } from "../../modals/campaignPaymentOrder.model";
import { CampaignPaymentTransaction } from "../../modals/campaignPaymentTransaction.model";
import { CampaignService } from "../../services/campaign.service";
import { RewardService } from "../../services/reward.service";
import { PlatformPricingSettingsService } from "../../services/platformPricingSettings.service";
import { notifyCampaignCompleted } from "../../services/notification.triggers";
import {
  TransactionSource,
  TransactionType,
} from "../../modals/rewardTransaction.model";
import { TransactionService } from "../../services/transaction.service";

const campaignService = new CommonService(Campaign);
const assignmentService = new CommonService(CampaignAssignment);

// ==================== UTILITY FUNCTIONS ====================

const normalizeStatus = (status?: string) =>
  status ? String(status).toLowerCase() : undefined;

const ensureObjectId = (id: string) =>
  mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null;

const resolveUploadValue = (input: any): string | undefined => {
  if (input === undefined || input === null) return undefined;
  if (Array.isArray(input)) {
    if (input.length === 0) return undefined;
    const first = input[0];
    if (!first) return undefined;
    if (typeof first === "string") return first;
    if (typeof first === "object") {
      if ("url" in first) return (first as any).url ?? "";
      if ("location" in first) return (first as any).location ?? "";
      if ("path" in first) return (first as any).path ?? "";
    }
    return undefined;
  }
  if (typeof input === "object") {
    if ("url" in input) return (input as any).url ?? "";
    if ("location" in input) return (input as any).location ?? "";
    if ("path" in input) return (input as any).path ?? "";
  }
  if (typeof input === "string") return input.trim();
  return undefined;
};

const findBrandIdForUser = async (userId: string) => {
  const brand = (await Brand.findOne({ userId }).lean()) as any;
  return brand?._id ?? null;
};

const findInfluencerByUser = async (userId: string) => {
  return (await Influencer.findOne({ userId }).lean()) as any;
};

const findVideographerByUser = async (userId: string) => {
  return (await Videographer.findOne({ userId }).lean()) as any;
};

const findAcceptorProfileByUser = async (user: any) => {
  if (!user?._id) return null;

  if (user.role === "brand") {
    const brand = (await Brand.findOne({ userId: user._id }).lean()) as any;
    return brand ? { profile: brand, role: "brand" as const } : null;
  }

  if (user.role === "videographer") {
    const videographer = (await Videographer.findOne({ userId: user._id }).lean()) as any;
    return videographer
      ? { profile: videographer, role: "videographer" as const }
      : null;
  }

  if (user.role === "influencer") {
    const influencer = (await Influencer.findOne({ userId: user._id }).lean()) as any;
    return influencer
      ? { profile: influencer, role: "influencer" as const }
      : null;
  }

  return null;
};

/**
 * Resolves creator ID and role based on user and request body
 */
const resolveCreator = async (
  user: any,
  body: any
): Promise<{ creatorId: string; creatorRole: UserRole } | null> => {
  const isAdmin = user?.role && Object.values(AdminRole).includes(user.role);

  // Explicit creator provided in body
  if (body.creatorId && body.creatorRole) {
    return {
      creatorId: body.creatorId,
      creatorRole: body.creatorRole as UserRole,
    };
  }

  // Infer from user role
  if (user?.role === "brand") {
    const brandId = await findBrandIdForUser(user._id);
    if (brandId) {
      return {
        creatorId: brandId.toString(),
        creatorRole: "brand",
      };
    }
  } else if (user?.role === "videographer") {
    const videographer = await findVideographerByUser(user._id);
    if (videographer) {
      return {
        creatorId: (videographer as any)._id.toString(),
        creatorRole: "videographer",
      };
    }
  } else if (user?.role === "influencer") {
    const influencer = await findInfluencerByUser(user._id);
    if (influencer) {
      return {
        creatorId: (influencer as any)._id.toString(),
        creatorRole: "influencer",
      };
    }
  } else if (isAdmin && body.creatorId && body.creatorRole) {
    return {
      creatorId: body.creatorId,
      creatorRole: body.creatorRole as UserRole,
    };
  }

  return null;
};

/**
 * Check if user has permission to manage campaign as creator
 */
const canManageCampaign = async (
  user: any,
  campaign: any
): Promise<boolean> => {
  const isAdmin = user?.role && Object.values(AdminRole).includes(user.role);
  if (isAdmin) return true;

  if (!campaign.creatorId) return false;

  // Check if user created this campaign (creatorId from campaign equals user._id from JWT)
  return String(campaign.creatorId) === String(user._id);
};

/**
 * Enrich campaign with acceptor counts and approved acceptors array
 * Calculates totalAcceptorsCount, approvedAcceptorsCount, approvedAcceptors
 */
const enrichCampaignWithApplicationData = (campaign: any) => {
  const campaignObj = campaign.toObject ? campaign.toObject() : { ...campaign };

  // Count total and approved applications from acceptors array
  const acceptors = campaignObj.acceptors || [];
  
  campaignObj.totalAcceptorsCount = acceptors.length;
  campaignObj.approvedAcceptorsCount = acceptors.filter(
    (acceptor: any) => acceptor.acceptanceStatus === "accepted"
  ).length;
  
  campaignObj.approvedAcceptors = acceptors.filter(
    (acceptor: any) => acceptor.acceptanceStatus === "accepted"
  );

  return campaignObj;
};

const buildAssignmentListPipeline = (filter: Record<string, any>) => [
  { $match: filter },
  {
    $lookup: {
      from: "campaigns",
      localField: "campaign",
      foreignField: "_id",
      as: "campaignData",
    },
  },
  {
    $unwind: {
      path: "$campaignData",
      preserveNullAndEmptyArrays: true,
    },
  },
  {
    $lookup: {
      from: "influencers",
      let: { acceptorId: "$acceptorId", role: "$acceptorRole" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$_id", "$$acceptorId"] },
                { $eq: ["$$role", "influencer"] },
              ],
            },
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "userData",
          },
        },
        {
          $unwind: {
            path: "$userData",
            preserveNullAndEmptyArrays: true,
          },
        },
      ],
      as: "influencerData",
    },
  },
  {
    $lookup: {
      from: "videographers",
      let: { acceptorId: "$acceptorId", role: "$acceptorRole" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$_id", "$$acceptorId"] },
                { $eq: ["$$role", "videographer"] },
              ],
            },
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "userData",
          },
        },
        {
          $unwind: {
            path: "$userData",
            preserveNullAndEmptyArrays: true,
          },
        },
      ],
      as: "videographerData",
    },
  },
  {
    $addFields: {
      campaignName: {
        $ifNull: ["$campaignData.name", { $ifNull: ["$campaignData.title", ""] }],
      },
      acceptorName: {
        $switch: {
          branches: [
            {
              case: { $eq: ["$acceptorRole", "influencer"] },
              then: {
                $let: {
                    vars: {
                      fullName: {
                        $trim: {
                          input: {
                            $ifNull: [
                              { $arrayElemAt: ["$influencerData.userData.firstName", 0] },
                              {
                                $ifNull: [
                                  { $arrayElemAt: ["$influencerData.userData.username", 0] },
                                  {
                                    $ifNull: [
                                      { $arrayElemAt: ["$influencerData.userData.email", 0] },
                                      "Unknown",
                                    ],
                                  },
                                ],
                              },
                            ],
                          },
                        },
                      },
                  },
                  in: {
                    $cond: [
                      { $gt: [{ $strLenCP: "$$fullName" }, 0] },
                      "$$fullName",
                      {
                        $ifNull: [
                          "$influencerData.userData.username",
                          { $ifNull: ["$influencerData.username", ""] },
                        ],
                      },
                    ],
                  },
                },
              },
            },
            {
              case: { $eq: ["$acceptorRole", "videographer"] },
              then: {
                $let: {
                    vars: {
                      fullName: {
                        $trim: {
                          input: {
                            $ifNull: [
                              { $arrayElemAt: ["$videographerData.userData.firstName", 0] },
                              {
                                $ifNull: [
                                  { $arrayElemAt: ["$videographerData.userData.username", 0] },
                                  {
                                    $ifNull: [
                                      { $arrayElemAt: ["$videographerData.userData.email", 0] },
                                      "Unknown",
                                    ],
                                  },
                                ],
                              },
                            ],
                          },
                        },
                      },
                  },
                  in: {
                    $cond: [
                      { $gt: [{ $strLenCP: "$$fullName" }, 0] },
                      "$$fullName",
                      {
                        $ifNull: [
                          "$videographerData.userData.username",
                          { $ifNull: ["$videographerData.username", ""] },
                        ],
                      },
                    ],
                  },
                },
              },
            },
          ],
          default: "",
        },
      },
      paymentStatus: {
        $cond: [
          { $eq: ["$status", "paid"] },
          "paid",
          {
            $cond: [
              { $eq: ["$escrowReleased", true] },
              "released",
              "pending",
            ],
          },
        ],
      },
    },
  },
  {
    $project: {
      _id: 1,
      campaign: 1,
      acceptorId: 1,
      acceptorRole: 1,
      status: 1,
      paymentStatus: 1,
      agreedFee: 1,
      commissionRate: 1,
      deliverables: 1,
      escrowReleased: 1,
      acceptorApproval: 1,
      creatorApproval: 1,
      createdAt: 1,
      updatedAt: 1,
      campaignData: 1,
      influencerData: 1,
      videographerData: 1,
      campaignName: 1,
      acceptorName: 1,
    },
  },
];

// ==================== CAMPAIGN MANAGEMENT ====================

export class PublicCampaignController {
  /* -------------------- PUBLIC BROWSE -------------------- */
  static async listPublic(req: Request, res: Response, next: NextFunction) {
    try {
      // Call service to handle public campaign filtering and listing
      const result = await CampaignService.listPublicCampaigns(req.query);

      // Enrich campaigns with application data
      const enrichedCampaigns = (result.result || []).map((campaign: any) =>
        enrichCampaignWithApplicationData(campaign)
      );

      // Return with pagination preserved
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result: enrichedCampaigns,
            pagination: result.pagination,
          },
          "Campaigns fetched"
        )
      );
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- PRICING SETTINGS -------------------- */
  static async getCampaignPricingSettings(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const snapshot = PlatformPricingSettingsService.getSnapshot();
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            currency: snapshot.currency,
            gst: snapshot.gst,
            campaign: snapshot.campaign,
          },
          "Campaign pricing settings fetched",
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  /* -------------------- PAYMENT ROUTES -------------------- */
  // CREATOR: create payment order (Razorpay)
  // Handles both COMMISSION and BUDGET payments
  static async createPaymentOrder(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      const { campaignId, paymentType = "commission", applySpinCredits = true } = req.body;
      
      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Get campaign
      let campaign;
      try {
        campaign = await campaignService.getById(campaignId, false);
        if (!campaign) {
          return res.status(404).json(new ApiError(404, "Campaign not found"));
        }
      } catch (err) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      // Verify creator ownership
      if (String(campaign.creatorId) !== String(userId)) {
        return res.status(403).json(new ApiError(403, "Only creator can proceed with payment"));
      }

      const baseAmount = Number(campaign.budget) || 0;
      const snapshot = PlatformPricingSettingsService.getSnapshot();
      
      let amountToPay = 0;
      let breakdown: any = {};

      // Determine what to pay based on paymentType
      let gstBreakdown: any = null;
      if (paymentType === "commission") {
        // Commission payment
        if ((campaign as any).commissionPaymentStatus === "paid") {
          return res.status(400).json(new ApiError(400, "Commission already paid"));
        }
        breakdown = PlatformPricingSettingsService.calculateCampaignCommission(baseAmount);
        gstBreakdown = PlatformPricingSettingsService.calculateGstBreakdown(
          breakdown.platformFee,
        );
        amountToPay = gstBreakdown.totalAmount;
      } else if (paymentType === "budget") {
        // Budget payment
        if ((campaign as any).budgetPaymentStatus === "paid") {
          return res.status(400).json(new ApiError(400, "Budget already paid"));
        }
        gstBreakdown = PlatformPricingSettingsService.calculateGstBreakdown(baseAmount);
        amountToPay = gstBreakdown.totalAmount; // Full budget plus GST for acceptors
      } else {
        return res.status(400).json(new ApiError(400, "Invalid paymentType. Must be 'commission' or 'budget'"));
      }

      // Get wallet and apply coin discounts
      const wallet = await RewardService.getOrCreateWallet(
        new mongoose.Types.ObjectId(userId),
      );
      const coinRate = snapshot.spin.coinToMoneyRate;
      const maxCoinsToApply =
        coinRate > 0 ? Math.floor(amountToPay / coinRate) : 0;
      const shouldApplySpinCredits = applySpinCredits !== false &&
        String(applySpinCredits).toLowerCase() !== "false";
      const coinDiscountCoins = shouldApplySpinCredits
        ? Math.min(
            Number((wallet as any).spinCredits || 0),
            maxCoinsToApply,
          )
        : 0;
      const coinDiscountAmount = Number(
        (coinDiscountCoins * coinRate).toFixed(2),
      );
      const amountDueNow = Number(
        Math.max(0, amountToPay - coinDiscountAmount).toFixed(2),
      );

      if (coinDiscountCoins > 0) {
        await RewardService.adjustBalance(
          {
            userId: new mongoose.Types.ObjectId(userId),
            coins: -coinDiscountCoins,
            type: TransactionType.SPEND,
            source: TransactionSource.CHECKOUT_CAMPAIGN,
            bucket: "spin",
            referenceId: String(campaign._id),
            metadata: {
              campaignId: String(campaign._id),
              paymentType,
              amount: amountToPay,
              coinDiscountCoins,
              coinDiscountAmount,
              currency: snapshot.currency,
            },
            idempotencyKey: `checkout:campaign:${String(campaign._id)}:${paymentType}:debit`,
          },
          (req as any).mongoSession,
        );
      }

      const paymentDetails = {
        ...(campaign.paymentDetails || {}),
        coinDiscountCoins,
        coinDiscountAmount,
        coinDiscountStatus: coinDiscountCoins > 0 ? "applied" : "none",
        amountPaid: amountDueNow,
        amountDueNow,
        baseAmount:
          paymentType === "commission"
            ? breakdown.platformFee
            : baseAmount,
        platformFee: paymentType === "commission" ? breakdown.platformFee : 0,
        gstPercentage:
          paymentType === "commission"
            ? gstBreakdown?.gstPercentage || 0
            : gstBreakdown?.gstPercentage || 0,
        gstAmount:
          paymentType === "commission"
            ? gstBreakdown?.gstAmount || 0
            : gstBreakdown?.gstAmount || 0,
        currency: snapshot.currency,
        applySpinCredits: shouldApplySpinCredits,
        paymentFor: paymentType,
        paymentType: paymentType,
        breakdown: {
          baseAmount:
            paymentType === "commission"
              ? breakdown.platformFee
              : baseAmount,
          platformFee: paymentType === "commission" ? breakdown.platformFee : 0,
          gstPercentage:
            paymentType === "commission"
              ? gstBreakdown?.gstPercentage || 0
              : gstBreakdown?.gstPercentage || 0,
          gstAmount:
            paymentType === "commission"
              ? gstBreakdown?.gstAmount || 0
              : gstBreakdown?.gstAmount || 0,
          tax:
            paymentType === "commission"
              ? gstBreakdown?.gstAmount || 0
              : gstBreakdown?.gstAmount || 0,
          totalAmount: amountToPay,
          coinDiscountAmount,
        },
      };

      if (amountDueNow <= 0) {
        // Payment fully covered by coins
        const updateData: any = {
          paymentDetails: {
            ...paymentDetails,
            status: "paid",
            paidAt: new Date(),
          },
        };

        // Update campaign payment status based on paymentType
        if (paymentType === "commission") {
          updateData.commissionPaymentStatus = "paid";
          updateData.commissionPaymentPaidAt = new Date();
        } else if (paymentType === "budget") {
          updateData.budgetPaymentStatus = "paid";
          updateData.budgetPaymentPaidAt = new Date();
          updateData.budgetPaymentPending = false;
        }

        const updatedCampaign = await campaignService.updateById(campaignId, updateData);

        return res.status(200).json(
          new ApiResponse(
            200,
            {
              requiresPayment: false,
              amountDueNow,
              paymentType,
              amount: amountToPay,
              gstPercentage:
                paymentType === "commission"
                  ? gstBreakdown?.gstPercentage || 0
                  : gstBreakdown?.gstPercentage || 0,
              gstAmount:
                paymentType === "commission"
                  ? gstBreakdown?.gstAmount || 0
                  : gstBreakdown?.gstAmount || 0,
              coinDiscountCoins,
              coinDiscountAmount,
              status: "paid",
              campaign: updatedCampaign,
            },
            `${paymentType === "commission" ? "Commission" : "Budget"} covered by reward coins`,
          ),
        );
      }

      const order = await RazorpayService.createOrder(
        amountDueNow,
        (campaign._id as any).toString?.() || String(campaign._id),
        {
          userId,
          userName: (req as any).user?.email || userId,
          paymentType, // Add paymentType to order metadata
        },
      );

      if (!order.success) {
        if (coinDiscountCoins > 0) {
          await RewardService.adjustBalance(
            {
              userId: new mongoose.Types.ObjectId(userId),
              coins: coinDiscountCoins,
              type: TransactionType.REFUND,
              source: TransactionSource.CHECKOUT_REFUND,
              bucket: "spin",
              referenceId: String(campaign._id),
              metadata: {
                campaignId: String(campaign._id),
                reason: "razorpay_order_creation_failed",
                paymentType,
                coinDiscountCoins,
                coinDiscountAmount,
              },
              idempotencyKey: `checkout:campaign:${String(campaign._id)}:${paymentType}:refund`,
            },
            (req as any).mongoSession,
          );
        }
        return res
          .status(500)
          .json(new ApiError(500, order.message || "Failed to create order"));
      }

      paymentDetails.orderId = (order.data as any).orderId;
      paymentDetails.status = "pending";

      // Update campaign with payment details
      await campaignService.updateById(campaignId, {
        paymentDetails,
      });

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            {
              ...order.data,
              amountDueNow,
              amount: amountToPay,
              gstPercentage:
                paymentType === "commission"
                  ? gstBreakdown?.gstPercentage || 0
                  : gstBreakdown?.gstPercentage || 0,
              gstAmount:
                paymentType === "commission"
                  ? gstBreakdown?.gstAmount || 0
                  : gstBreakdown?.gstAmount || 0,
              paymentType,
              coinDiscountCoins,
              coinDiscountAmount,
              requiresPayment: true,
            },
            `Order created for ${paymentType === "commission" ? "commission" : "budget"} payment`,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: verify payment (Razorpay)
  // Handles both COMMISSION and BUDGET payment verification
  static async verifyPayment(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      const {
        campaignId,
        paymentType = "commission",
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      } = req.body;

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      if (!paymentType || !["commission", "budget"].includes(paymentType)) {
        return res.status(400).json(new ApiError(400, "Invalid paymentType. Must be 'commission' or 'budget'"));
      }

      // Get campaign
      let campaign;
      try {
        campaign = await campaignService.getById(campaignId, false);
      } catch (err) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      if (String(campaign.creatorId) !== String(userId)) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      const storedOrderId = campaign.paymentDetails?.orderId?.toString?.() || "";
      if (storedOrderId && storedOrderId !== razorpayOrderId) {
        return res
          .status(400)
          .json(new ApiError(400, "Payment order mismatch"));
      }

      const valid = RazorpayService.verifyPaymentSignature(
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      );
      if (!valid) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid payment signature"));
      }

      // Update campaign payment status based on paymentType
      const updateData: any = {
        paymentDetails: {
          ...(campaign as any).paymentDetails,
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature,
          status: "paid",
          paidAt: new Date(),
        },
      };

      if (paymentType === "commission") {
        updateData.commissionPaymentStatus = "paid";
        updateData.commissionPaymentPaidAt = new Date();
      } else if (paymentType === "budget") {
        updateData.budgetPaymentStatus = "paid";
        updateData.budgetPaymentPaidAt = new Date();
        updateData.budgetPaymentPending = false;
      }

      const updated = await campaignService.updateById(campaignId, updateData);

      // CREATE TRANSACTION RECORD
      try {
        const amount = Number((campaign as any).paymentDetails?.amountDueNow) || 
                      Number((campaign as any).budget) || 0;
        
        const txn = await TransactionService.createPaymentTransaction({
          userId,
          campaignId,
          amount,
          type: paymentType === "commission" ? "campaign_payment" : "campaign_payment",
          source: "campaign",
          paymentMethod: "razorpay",
          razorpayOrderId,
          razorpayPaymentId,
          breakdown: (campaign as any).paymentDetails?.breakdown,
        });

        // Mark the transaction as paid/completed after successful verification
        await TransactionService.updateTransactionStatus(txn.transactionId, "completed", {
          completedAt: new Date(),
          referenceNumber: razorpayPaymentId,
          paymentStatus: "paid",
        });
      } catch (txnError) {
        // Log error but don't fail the payment verification
        console.warn("Transaction creation warning:", txnError);
      }

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            {
              campaign: updated,
              paymentType,
              status: "verified",
            },
            `${paymentType === "commission" ? "Commission" : "Budget"} payment verified successfully`,
          ),
        );
    } catch (err) {
      next(err);
    }
  }
      

  // RAZORPAY WEBHOOK: payment captured / order paid for campaigns
  static async handlePaymentWebhook(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const signature = req.header("x-razorpay-signature")?.trim() || "";
      const rawBody = (req as any).rawBody;

      if (!signature) {
        return res.status(400).json(new ApiError(400, "Missing webhook signature"));
      }

      if (!rawBody || typeof rawBody !== "string") {
        return res.status(400).json(new ApiError(400, "Missing webhook body"));
      }

      const valid = RazorpayService.verifyWebhookSignature(rawBody, signature);
      if (!valid) {
        return res.status(400).json(new ApiError(400, "Invalid webhook signature"));
      }

      const payload = JSON.parse(rawBody);
      const event = payload?.event?.toString?.() || "";
      const isPaymentCaptured = event === "payment.captured";
      const isOrderPaid = event === "order.paid";

      if (!isPaymentCaptured && !isOrderPaid) {
        return res
          .status(200)
          .json(new ApiResponse(200, { ignored: true, event }, "Webhook ignored"));
      }

      const orderId =
        payload?.payload?.payment?.entity?.order_id ||
        payload?.payload?.order?.entity?.id ||
        payload?.payload?.order?.entity?.order_id ||
        "";

      if (!orderId) {
        return res
          .status(200)
          .json(new ApiResponse(200, { ignored: true, event }, "Order id missing"));
      }

      const campaign = await Campaign.findOne({
        $or: [
          { "paymentDetails.orderId": orderId },
          { "paymentDetails.razorpayOrderId": orderId },
        ],
      });

      if (!campaign) {
        return res
          .status(200)
          .json(new ApiResponse(200, { ignored: true, orderId }, "Campaign not found for webhook"));
      }

      if (campaign.paymentStatus === "paid") {
        return res
          .status(200)
          .json(new ApiResponse(200, campaign, "Webhook already processed"));
      }

      const paymentEntity = payload?.payload?.payment?.entity || {};
      const updated = await campaignService.updateById(String(campaign._id), {
        paymentStatus: "paid",
        paymentDetails: {
          ...(campaign as any).paymentDetails,
          orderId,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentEntity?.id,
          razorpaySignature: signature,
          amountPaid:
            typeof paymentEntity?.amount === "number"
              ? paymentEntity.amount / 100
              : (campaign as any)?.paymentDetails?.amountPaid,
          status: "paid",
          paidAt: new Date(),
          webhookEvent: event,
          webhookEventId: payload?.payload?.payment?.entity?.id || "",
        },
      });

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Webhook payment captured"));
    } catch (error) {
      next(error);
    }
  }

  /* -------------------- UNIFIED CREATE -------------------- */
  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Call service to handle all business logic
      const doc = await CampaignService.createCampaign(user, req.body);

      // Enrich campaign with application data
      const enrichedCampaign = enrichCampaignWithApplicationData(doc);

      return res
        .status(201)
        .json(new ApiResponse(201, enrichedCampaign, "Campaign created successfully"));
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- UNIFIED LIST -------------------- */
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Call service to handle filter building and campaign listing
      const result = await CampaignService.listUserCampaigns(user, req.query);

      // Enrich campaigns with application data
      const enrichedCampaigns = (result.result || []).map((campaign: any) =>
        enrichCampaignWithApplicationData(campaign)
      );

      // Return with pagination preserved
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result: enrichedCampaigns,
            pagination: result.pagination,
          },
          "Campaigns fetched"
        )
      );
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- UNIFIED GET BY ID -------------------- */
  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = (req as any).user;

      // Call service to handle access control validation
      const campaign = await CampaignService.getCampaignById(id, user);

      // Enrich campaign with application data
      const enrichedCampaign = enrichCampaignWithApplicationData(campaign);

      return res
        .status(200)
        .json(new ApiResponse(200, enrichedCampaign, "Campaign fetched"));
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- UNIFIED UPDATE -------------------- */
  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = (req as any).user;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const campaign = await campaignService.getById(id, false);
      if (!campaign) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (!isAdmin && (campaign as any).status !== "pending") {
        return res
          .status(400)
          .json(new ApiError(400, "Only pending campaigns can be updated"));
      }

      // Call service to handle update with validation
      const updated = await CampaignService.updateCampaign(id, user, req.body);

      // Enrich campaign with application data
      const enrichedCampaign = enrichCampaignWithApplicationData(updated);

      return res
        .status(200)
        .json(new ApiResponse(200, enrichedCampaign, "Campaign updated"));
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- UNIFIED DELETE -------------------- */
  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = (req as any).user;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const campaign = await campaignService.getById(id, false);
      if (!campaign) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (!isAdmin && (campaign as any).status !== "pending") {
        return res
          .status(400)
          .json(new ApiError(400, "Only pending campaigns can be deleted"));
      }

      // Call service to handle delete with validation
      await CampaignService.deleteCampaign(id, user);

      return res.status(200).json(new ApiResponse(200, {}, "Campaign deleted"));
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- INVITATION & ASSIGNMENT -------------------- */

  /**
   * Invite someone to a campaign (acceptor)
   * Creator specifies target role (influencer/videographer/brand)
   */
  static async invite(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const { campaignId } = req.params;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Call service to handle all business logic
      const { assignment, isNew } = await CampaignService.inviteAcceptor(
        user,
        campaignId,
        req.body
      );

      // Enable direct messaging when creator sends invitation
      if (assignment?.campaign) {
        await Campaign.findByIdAndUpdate(
          assignment.campaign,
          { directMessage: "allowed" },
          { new: true }
        );
      }

      const message = isNew ? "Invitation sent" : "Invitation resent";
      const status = isNew ? 201 : 200;

      return res
        .status(status)
        .json(new ApiResponse(status, assignment, message));
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- ACCEPTOR ACTIONS -------------------- */

  /**
   * Accept campaign invitation as acceptor
   */
  static async acceptInvitation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      const { assignmentId } = req.params;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Call service to handle all business logic
      const assignment = await CampaignService.acceptInvitation(user, assignmentId);

      // Enable direct messaging when acceptor accepts invitation
      if (assignment?.campaign) {
        await Campaign.findByIdAndUpdate(
          assignment.campaign,
          { directMessage: "allowed" },
          { new: true }
        );
      }

      return res
        .status(200)
        .json(new ApiResponse(200, assignment, "Invitation accepted successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Reject campaign invitation as acceptor
   */
  static async rejectInvitation(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      const { assignmentId } = req.params;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Call service to handle all business logic
      const assignment = await CampaignService.rejectInvitation(user, assignmentId);

      return res
        .status(200)
        .json(new ApiResponse(200, assignment, "Invitation rejected"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Apply to a public campaign
   * Applicant must be an approved influencer or videographer
   */
  static async apply(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const { campaignId } = req.params;
      console.log("Applying to campaign:", campaignId, "by user:", user?._id);

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Verify applicant profile is approved
      if (user.role === "influencer") {
        const influencer = await Influencer.findOne({ userId: user._id });
        if (!influencer) {
          return res.status(400).json(new ApiError(400, "Influencer profile not found"));
        }
        if (influencer.status !== "approved") {
          return res.status(403).json(
            new ApiError(403, "Your influencer profile is not approved. Only approved influencers can apply to campaigns.")
          );
        }
      } else if (user.role === "videographer") {
        const videographer = await Videographer.findOne({ userId: user._id });
        console.log(videographer, "Videographer profile for user:", user._id);
        if (!videographer) {
          return res.status(400).json(new ApiError(400, "Videographer profile not found"));
        }
        if (videographer.status !== "approved") {
          return res.status(403).json(
            new ApiError(403, "Your videographer profile is not approved. Only approved videographers can apply to campaigns.")
          );
        }
      } else {
        return res.status(400).json(
          new ApiError(400, "Only influencers and videographers can apply to campaigns")
        );
      }

      // Call service to handle all business logic
      const assignment = await CampaignService.applyForCampaign(
        user,
        campaignId,
        req.body
      );

      return res
        .status(201)
        .json(new ApiResponse(201, assignment, "Applied successfully"));
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- BARTER SHIPPING -------------------- */
  // static async createBarterShipment(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ) {
  //   try {
  //     const user = (req as any).user;
  //     if (!user?._id)
  //       return res.status(401).json(new ApiError(401, "Unauthorized"));

  //     const { assignmentId } = req.params;
  //     const assignment = await CampaignAssignment.findById(assignmentId);
  //     if (!assignment)
  //       return res.status(404).json(new ApiError(404, "Assignment not found"));

  //     const campaign = await Campaign.findById(assignment.campaign);
  //     if (!campaign || campaign.campaignType !== "barter") {
  //       return res
  //         .status(400)
  //         .json(new ApiError(400, "Not a barter assignment"));
  //     }

  //     // Verify creator
  //     const canManage = await canManageCampaign(user, campaign);
  //     if (!canManage) {
  //       return res.status(403).json(new ApiError(403, "Forbidden"));
  //     }

  //     const {
  //       name,
  //       phone,
  //       address,
  //       city,
  //       state,
  //       pincode,
  //       weight = 1,
  //       length = 10,
  //       breadth = 10,
  //       height = 10,
  //     } = req.body || {};

  //     if (!name || !phone || !address || !city || !state || !pincode) {
  //       return res
  //         .status(400)
  //         .json(new ApiError(400, "Shipping address fields are required"));
  //     }

  //     const shiprocketPayload = {
  //       order_id: assignment._id.toString(),
  //       order_date: new Date().toISOString(),
  //       billing_customer_name: name,
  //       billing_last_name: "",
  //       billing_address: address,
  //       billing_city: city,
  //       billing_state: state,
  //       billing_country: "India",
  //       billing_pincode: pincode,
  //       billing_email: user?.email || "n/a@example.com",
  //       billing_phone: phone,
  //       shipping_is_billing: true,
  //       order_items: [
  //         {
  //           name: `Barter shipment for assignment ${assignment._id}`,
  //           sku: `barter-${assignment._id}`,
  //           units: 1,
  //           selling_price: 0,
  //         },
  //       ],
  //       payment_method: "Prepaid",
  //       sub_total: 0,
  //       length,
  //       breadth,
  //       height,
  //       weight,
  //     };

  //     const shiprocket = await ShiprocketService.createOrder(shiprocketPayload);
  //     const shipping = await Shipping.create({
  //       assignment: assignment._id,
  //       campaign: assignment.campaign,
  //       acceptorId: assignment.acceptorId,
  //       provider: "shiprocket",
  //       status: shiprocket.success ? "created" : "failed",
  //       awb: (shiprocket.data as any)?.awb_code,
  //       trackingId: (shiprocket.data as any)?.shipment_id,
  //       labelUrl: (shiprocket.data as any)?.label_url,
  //       manifestUrl: (shiprocket.data as any)?.manifest_url,
  //       orderMeta: shiprocket.data || { error: shiprocket.message },
  //       address: { name, phone, address, city, state, pincode },
  //     });

  //     return res
  //       .status(shiprocket.success ? 201 : 500)
  //       .json(
  //         new ApiResponse(
  //           shiprocket.success ? 201 : 500,
  //           shipping,
  //           shiprocket.success
  //             ? "Shipment created"
  //             : shiprocket.message || "Shipment creation failed"
  //         )
  //       );
  //   } catch (err) {
  //     next(err);
  //   }
  // }



  // static async updateShippingStatus(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ) {
  //   try {
  //     const { shippingId } = req.params;
  //     const status = String(req.body.status || "").toLowerCase();
  //     const allowed = [
  //       "created",
  //       "label_generated",
  //       "in_transit",
  //       "delivered",
  //       "cancelled",
  //       "failed",
  //     ];
  //     if (!allowed.includes(status)) {
  //       return res.status(400).json(new ApiError(400, "Invalid status"));
  //     }

  //     const shipping = await Shipping.findByIdAndUpdate(
  //       shippingId,
  //       { status },
  //       { new: true }
  //     );
  //     if (!shipping)
  //       return res.status(404).json(new ApiError(404, "Shipping not found"));

  //     return res
  //       .status(200)
  //       .json(new ApiResponse(200, shipping, "Shipping updated"));
  //   } catch (err) {
  //     next(err);
  //   }
  // }

  /* -------------------- AFFILIATE / COMMISSION -------------------- */
  static async generateAffiliateCode(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const { assignmentId } = req.params;
      const assignment = await CampaignAssignment.findById(assignmentId);
      if (!assignment)
        return res.status(404).json(new ApiError(404, "Assignment not found"));

      const userProfile = await findInfluencerByUser(user._id);
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);

      if (
        !isAdmin &&
        (!userProfile ||
          String(assignment.acceptorId) !== String(userProfile._id))
      ) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      const existing = await AffiliateCode.findOne({
        assignment: assignment._id,
      });
      if (existing) {
        return res
          .status(200)
          .json(
            new ApiResponse(200, existing, "Affiliate code already exists")
          );
      }

      const randomCode = `AFF-${Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase()}`;
      const commissionRate = assignment.agreedFee || 0;

      const code = await AffiliateCode.create({
        code: randomCode,
        campaign: assignment.campaign,
        assignment: assignment._id,
        acceptorId: assignment.acceptorId,
        commissionRate,
      });

      return res
        .status(201)
        .json(new ApiResponse(201, code, "Affiliate code generated"));
    } catch (err) {
      next(err);
    }
  }

  static async trackAffiliateConversion(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { code, orderValue } = req.body;
      if (!code || orderValue === undefined) {
        return res
          .status(400)
          .json(new ApiError(400, "code and orderValue are required"));
      }

      const affiliate = await AffiliateCode.findOne({ code, active: true });
      if (!affiliate)
        return res
          .status(404)
          .json(new ApiError(404, "Affiliate code not found"));

      const commissionRate = affiliate.commissionRate || 0;
      const orderAmount = Number(orderValue) || 0;
      const commission = (orderAmount * commissionRate) / 100;

      affiliate.conversions += 1;
      affiliate.revenue += orderAmount;
      affiliate.payoutAccrued += commission;
      affiliate.lastUsedAt = new Date();
      await affiliate.save();

      if (commission > 0 && affiliate.acceptorId) {
        await PaymentService.adjustBalance({
          userId: affiliate.acceptorId,
          type: "credit",
          amount: commission,
          source: "affiliate_commission",
          currency: "INR",
          meta: {
            affiliateCode: affiliate._id,
            campaign: affiliate.campaign,
          },
        });
      }

      return res.status(200).json(
        new ApiResponse(200, {
          commission,
          revenue: affiliate.revenue,
          conversions: affiliate.conversions,
        })
      );
    } catch (err) {
      next(err);
    }
  }

  /* -------------------- MY ASSIGNMENTS -------------------- */
  static async listMyAssignments(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const acceptor = await findAcceptorProfileByUser(user);
      if (!acceptor)
        return res
          .status(400)
          .json(new ApiError(400, "Accepting profile not found"));

      const statusParam = normalizeStatus((req.params as any).status);

      // Match by either User ID or Profile ID for flexibility
      const filter: any = {
        acceptorId: {
          $in: [
            new mongoose.Types.ObjectId(user._id),
            new mongoose.Types.ObjectId(acceptor.profile._id),
          ],
        },
      };

      if (statusParam) {
        filter.status = statusParam;
      }

      const result = await assignmentService.getAll({ ...req.query, status: undefined }, buildAssignmentListPipeline(filter));

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Assignments fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async listAllAssignments(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      const isAdmin = user?.role && Object.values(AdminRole).includes(user.role);

      if (!user?._id || !isAdmin) {
        return res.status(403).json(new ApiError(403, "Admin access required"));
      }

      const statusParam = normalizeStatus((req.query as any).status);
      const filter: any = {};

      if (statusParam) {
        filter.status = statusParam;
      }

      const result = await assignmentService.getAll(
        { ...req.query, status: undefined },
        buildAssignmentListPipeline(filter)
      );

      return res
        .status(200)
        .json(new ApiResponse(200, result, "All assignments fetched"));
    } catch (err) {
      next(err);
    }
  }

  static async getMyAssignment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      const { assignmentId } = req.params;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const assignment = await CampaignAssignment.findById(assignmentId);
      if (!assignment) {
        return res.status(404).json(new ApiError(404, "Assignment not found"));
      }

      // Verify this user is the acceptor
      const acceptor = await findAcceptorProfileByUser(user);
      if (!acceptor || String(assignment.acceptorId) !== String(acceptor.profile._id)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      return res
        .status(200)
        .json(new ApiResponse(200, assignment, "Assignment fetched"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * List all applications for campaigns created by the current user
   * GET /my-campaigns/applications
   */
  static async listApplicationsForMyCampaigns(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Find all campaigns created by this user
      const myCampaigns = await Campaign.find({
        creatorId: new mongoose.Types.ObjectId(user._id),
      }).select("_id");

      if (myCampaigns.length === 0) {
        return res
          .status(200)
          .json(new ApiResponse(200, { data: [], pagination: { total: 0, page: 1, limit: 10 } }, "No campaigns found"));
      }

      const campaignIds = myCampaigns.map((c) => c._id);

      const statusParam = normalizeStatus((req.query as any).status);
      const filter: any = {
        campaign: { $in: campaignIds },
      };

      if (statusParam) {
        filter.status = statusParam;
      }

      const result = await assignmentService.getAll(
        { ...req.query, status: undefined },
        [
          { $match: filter },
          {
            $lookup: {
              from: "campaigns",
              localField: "campaign",
              foreignField: "_id",
              as: "campaignData",
            },
          },
          {
            $unwind: {
              path: "$campaignData",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: "influencers",
              let: { acceptorId: "$acceptorId", role: "$acceptorRole" },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ["$_id", "$$acceptorId"] },
                        { $eq: ["$$role", "influencer"] },
                      ],
                    },
                  },
                },
              ],
              as: "influencerData",
            },
          },
          {
            $lookup: {
              from: "videographers",
              let: { acceptorId: "$acceptorId", role: "$acceptorRole" },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ["$_id", "$$acceptorId"] },
                        { $eq: ["$$role", "videographer"] },
                      ],
                    },
                  },
                },
              ],
              as: "videographerData",
            },
          },
          {
            $project: {
              _id: 1,
              acceptorId: 1,
              acceptorRole: 1,
              status: 1,
              agreedFee: 1,
              commissionRate: 1,
              deliverables: 1,
              createdAt: 1,
              updatedAt: 1,
              campaignData: 1,
              influencerData: {
                $cond: [{ $gt: [{ $size: "$influencerData" }, 0] }, { $arrayElemAt: ["$influencerData", 0] }, null],
              },
              videographerData: {
                $cond: [{ $gt: [{ $size: "$videographerData" }, 0] }, { $arrayElemAt: ["$videographerData", 0] }, null],
              },
            },
          },
        ]
      );

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Applications for my campaigns fetched"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * List all applications for a specific campaign
   * GET /:campaignId/applications
   */
  static async getApplicationsForCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      const { campaignId } = req.params;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Verify campaign exists and user is creator
      const campaign = await Campaign.findById(campaignId);
      console.log("campaign found for applications :", campaign);
      if (!campaign) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      if (String(campaign.creatorId) !== String(user._id)) {
        return res
          .status(403)
          .json(new ApiError(403, "You can only view applications for your own campaigns"));
      }

      const statusParam = normalizeStatus((req.query as any).status);
      const filter: any = {
        campaign: new mongoose.Types.ObjectId(campaignId),
      };

      if (statusParam) {
        filter.status = statusParam;
      }

      const result = await assignmentService.getAll(
        { ...req.query, status: undefined },
        [
          { $match: filter },
          // Lookup influencer profile and their user info
          {
            $lookup: {
              from: "influencers",
              let: { acceptorId: "$acceptorId", role: "$acceptorRole" },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ["$_id", "$$acceptorId"] },
                        { $eq: ["$$role", "influencer"] },
                      ],
                    },
                  },
                },
                // Nested lookup to get User data for influencer
                {
                  $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    as: "userData",
                  },
                },
                {
                  $unwind: {
                    path: "$userData",
                    preserveNullAndEmptyArrays: true,
                  },
                },
              ],
              as: "influencerData",
            },
          },
          // Lookup videographer profile and their user info
          {
            $lookup: {
              from: "videographers",
              let: { acceptorId: "$acceptorId", role: "$acceptorRole" },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ["$_id", "$$acceptorId"] },
                        { $eq: ["$$role", "videographer"] },
                      ],
                    },
                  },
                },
                // Nested lookup to get User data for videographer
                {
                  $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    as: "userData",
                  },
                },
                {
                  $unwind: {
                    path: "$userData",
                    preserveNullAndEmptyArrays: true,
                  },
                },
              ],
              as: "videographerData",
            },
          },
          // Lookup campaign details
          {
            $lookup: {
              from: "campaigns",
              localField: "campaign",
              foreignField: "_id",
              as: "campaignData",
            },
          },
          {
            $unwind: {
              path: "$campaignData",
              preserveNullAndEmptyArrays: true,
            },
          },
          // Project with enriched acceptor data only
          {
            $project: {
              _id: 1,
              acceptorId: 1,
              acceptorRole: 1,
              status: 1,
              agreedFee: 1,
              commissionRate: 1,
              deliverables: 1,
              createdAt: 1,
              updatedAt: 1,
              campaignData: 1,
              acceptorApproval: 1,
              creatorApproval: 1,
              acceptorInfo: {
                $cond: [
                  { $gt: [{ $size: "$influencerData" }, 0] },
                  {
                    influencerId: { $arrayElemAt: ["$influencerData._id", 0] },
                    userId: { $arrayElemAt: ["$influencerData.userData._id", 0] },
                    name: {
                      $ifNull: [
                        { $arrayElemAt: ["$influencerData.userData.firstName", 0] },
                        {
                          $ifNull: [
                            { $arrayElemAt: ["$influencerData.userData.username", 0] },
                            {
                              $ifNull: [
                                { $arrayElemAt: ["$influencerData.userData.email", 0] },
                                "Unknown",
                              ],
                            },
                          ],
                        },
                      ],
                    },
                    email: { $arrayElemAt: ["$influencerData.userData.email", 0] },
                    phone: { $arrayElemAt: ["$influencerData.userData.phone", 0] },
                    mobile: { $arrayElemAt: ["$influencerData.userData.mobile", 0] },
                    avatar: { $arrayElemAt: ["$influencerData.userData.avatar", 0] },
                    username: { $arrayElemAt: ["$influencerData.userData.username", 0] },
                  },
                  {
                    $cond: [
                      { $gt: [{ $size: "$videographerData" }, 0] },
                      {
                        videographerId: { $arrayElemAt: ["$videographerData._id", 0] },
                        userId: { $arrayElemAt: ["$videographerData.userData._id", 0] },
                        name: {
                          $ifNull: [
                            { $arrayElemAt: ["$videographerData.userData.firstName", 0] },
                            {
                              $ifNull: [
                                { $arrayElemAt: ["$videographerData.userData.username", 0] },
                                {
                                  $ifNull: [
                                    { $arrayElemAt: ["$videographerData.userData.email", 0] },
                                    "Unknown",
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                        email: { $arrayElemAt: ["$videographerData.userData.email", 0] },
                        phone: { $arrayElemAt: ["$videographerData.userData.phone", 0] },
                        mobile: { $arrayElemAt: ["$videographerData.userData.mobile", 0] },
                        avatar: { $arrayElemAt: ["$videographerData.userData.avatar", 0] },
                        username: { $arrayElemAt: ["$videographerData.userData.username", 0] },
                      },
                      null,
                    ],
                  },
                ],
              },
            },
          },
        ]
      );

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Applications for campaign fetched"));
    } catch (err) {
      next(err);
    }
  }

  // static async submitDeliverables(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ) {
  //   try {
  //     const user = (req as any).user;
  //     const { assignmentId } = req.params;
  //     const { deliverables } = req.body;

  //     if (!user?._id) {
  //       return res.status(401).json(new ApiError(401, "Unauthorized"));
  //     }

  //     const assignment = await CampaignAssignment.findById(assignmentId);
  //     if (!assignment) {
  //       return res.status(404).json(new ApiError(404, "Assignment not found"));
  //     }

  //     // Verify this user is the acceptor
  //     const acceptor = await findAcceptorProfileByUser(user);
  //     if (!acceptor || String(assignment.acceptorId) !== String(acceptor.profile._id)) {
  //       return res.status(403).json(new ApiError(403, "Forbidden"));
  //     }

  //     assignment.deliverables = deliverables ?? assignment.deliverables;
  //     assignment.status = "submitted";
  //     await assignment.save();

  //     return res
  //       .status(200)
  //       .json(new ApiResponse(200, assignment, "Deliverables submitted"));
  //   } catch (err) {
  //     next(err);
  //   }
  // }

  /* -------------------- CREATOR REVIEW -------------------- */
  
  /**
   * Get assignment details with deliverables for creator to review
   * Creator views this before approving/rejecting
   */
  static async viewAssignmentForReview(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      const { assignmentId } = req.params;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const assignment = await CampaignAssignment.findById(assignmentId)
        .populate("campaign", "name description")
        .populate("acceptorId", "name email avatar");

      if (!assignment) {
        return res.status(404).json(new ApiError(404, "Assignment not found"));
      }

      // Get campaign to verify user is creator
      const campaign = await Campaign.findById(assignment.campaign);
      if (!campaign) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      // Verify user is creator
      const canManage = await canManageCampaign(user, campaign);
      if (!canManage) {
        return res.status(403).json(new ApiError(403, "Forbidden - Only creator can view submissions"));
      }

      // Check if assignment has been submitted
      if (assignment.status !== "submitted") {
        return res.status(400).json(
          new ApiError(400, `Cannot review assignment. Current status: ${assignment.status}`)
        );
      }

      return res
        .status(200)
        .json(new ApiResponse(200, assignment, "Assignment submission retrieved"));
    } catch (err) {
      next(err);
    }
  }

  static async reviewAssignment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      const { assignmentId } = req.params;
      const { reviewStatus, notes } = req.body;
      console.log("Reviewing assignment:", { assignmentId, reviewStatus, notes });
      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const assignment = await CampaignAssignment.findById(assignmentId);
      if (!assignment) {
        return res.status(404).json(new ApiError(404, "Assignment not found"));
      }

      const campaign = await Campaign.findById(assignment.campaign);
      if (!campaign) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      // Verify user is creator
      const canManage = await canManageCampaign(user, campaign);
      if (!canManage) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      const allowedStatuses = ["accepted", "rejected", "approved"];
      if (!reviewStatus || !allowedStatuses.includes(reviewStatus)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid review status"));
      }

      // If rejecting, mark as declined
      if (reviewStatus === "rejected") {
        assignment.status = "declined";
        if (notes) {
          assignment.reviewNotes = notes;
        }
        await assignment.save();
        return res
          .status(200)
          .json(new ApiResponse(200, assignment, "Assignment rejected"));
      }

      // For approval: Check if budget payment is required (only for FIRST acceptor)
      // If budget already paid, approve immediately. Otherwise, initiate payment flow.
      const budgetPaymentStatus = (campaign as any).budgetPaymentStatus;
      const isBudgetAlreadyPaid = budgetPaymentStatus === "paid";

      if (!isBudgetAlreadyPaid) {
        // FIRST ACCEPTOR: Need to create budget payment order
        // Do NOT mark assignment as accepted yet
        try {
          // Get creator details for payment
          const creatorWallet = await RewardService.getOrCreateWallet(
            new mongoose.Types.ObjectId(campaign.creatorId)
          );
          
          const baseAmount = Number(campaign.budget) || 0;
          const snapshot = PlatformPricingSettingsService.getSnapshot();
          
          // For budget payment, the full budget plus GST is the amount
          const gstBreakdown = PlatformPricingSettingsService.calculateGstBreakdown(baseAmount);
          const amountToPay = gstBreakdown.totalAmount;

          // Get wallet and apply coin discounts
          const coinRate = snapshot.spin.coinToMoneyRate;
          const maxCoinsToApply = coinRate > 0 ? Math.floor(amountToPay / coinRate) : 0;
          const coinDiscountCoins = Math.min(
            Number((creatorWallet as any).spinCredits || 0),
            maxCoinsToApply
          );
          const coinDiscountAmount = Number(
            (coinDiscountCoins * coinRate).toFixed(2)
          );
          const amountDueNow = Number(
            Math.max(0, amountToPay - coinDiscountAmount).toFixed(2)
          );

          if (coinDiscountCoins > 0) {
            await RewardService.adjustBalance(
              {
                userId: new mongoose.Types.ObjectId(campaign.creatorId),
                coins: -coinDiscountCoins,
                type: TransactionType.SPEND,
                source: TransactionSource.CHECKOUT_CAMPAIGN,
                bucket: "spin",
                referenceId: String(campaign._id),
                metadata: {
                  campaignId: String(campaign._id),
                  paymentType: "budget",
                  amount: amountToPay,
                  coinDiscountCoins,
                  coinDiscountAmount,
                  currency: snapshot.currency,
                },
                idempotencyKey: `checkout:campaign:${String(campaign._id)}:budget:debit`,
              }
            );
          }

          const paymentDetails = {
            ...(campaign.paymentDetails || {}),
            coinDiscountCoins,
            coinDiscountAmount,
            coinDiscountStatus: coinDiscountCoins > 0 ? "applied" : "none",
            amountPaid: amountDueNow,
            amountDueNow,
            baseAmount,
            gstPercentage: gstBreakdown.gstPercentage,
            gstAmount: gstBreakdown.gstAmount,
            currency: snapshot.currency,
            paymentFor: "budget",
            paymentType: "budget",
            breakdown: {
              baseAmount,
              platformFee: 0,
              gstPercentage: gstBreakdown.gstPercentage,
              gstAmount: gstBreakdown.gstAmount,
              tax: gstBreakdown.gstAmount,
              totalAmount: amountToPay,
              coinDiscountAmount,
            },
          };

          if (amountDueNow <= 0) {
            // Payment fully covered by coins - mark budget as paid and approve assignment
            const updateData: any = {
              paymentDetails: {
                ...paymentDetails,
                status: "paid",
                paidAt: new Date(),
              },
              budgetPaymentStatus: "paid",
              budgetPaymentPaidAt: new Date(),
              budgetPaymentPending: false,
            };

            await Campaign.findByIdAndUpdate(campaign._id, updateData, { new: true });

            // Now mark assignment as accepted
            assignment.status = "accepted";
            if (notes) {
              assignment.reviewNotes = notes;
            }
            await assignment.save();

            // Enable direct messaging
            await Campaign.findByIdAndUpdate(
              assignment.campaign,
              { directMessage: "allowed" },
              { new: true }
            );

            return res.status(200).json(
              new ApiResponse(
                200,
                {
                  assignment,
                  paymentStatus: "paid",
                  message: "Budget payment covered by reward coins. Acceptor approved.",
                },
                "Acceptor approved with coin-covered budget payment"
              )
            );
          }

          // Create Razorpay order for budget payment
          const order = await RazorpayService.createOrder(
            amountDueNow,
            (campaign._id as any).toString?.() || String(campaign._id),
            {
              userId: campaign.creatorId,
              userName: user?.email || campaign.creatorId,
              paymentType: "budget",
              assignmentId: assignmentId,
            }
          );

          if (!order.success) {
            if (coinDiscountCoins > 0) {
              await RewardService.adjustBalance(
                {
                  userId: new mongoose.Types.ObjectId(campaign.creatorId),
                  coins: coinDiscountCoins,
                  type: TransactionType.REFUND,
                  source: TransactionSource.CHECKOUT_REFUND,
                  bucket: "spin",
                  referenceId: String(campaign._id),
                  metadata: {
                    campaignId: String(campaign._id),
                    reason: "razorpay_order_creation_failed",
                    paymentType: "budget",
                    coinDiscountCoins,
                    coinDiscountAmount,
                  },
                  idempotencyKey: `checkout:campaign:${String(campaign._id)}:budget:refund`,
                }
              );
            }
            return res.status(500).json(
              new ApiError(500, order.message || "Failed to create payment order")
            );
          }

          paymentDetails.orderId = (order.data as any).orderId;
          paymentDetails.status = "pending";

          // Save assignment with pending approval and payment details
          assignment.status = "pending_payment";
          assignment.paymentResources = {
            razorpayOrderId: (order.data as any).orderId,
            assignmentId: assignmentId,
          };
          if (notes) {
            assignment.reviewNotes = notes;
          }
          await assignment.save();

          // Update campaign with payment details and mark budget payment as pending
          await Campaign.findByIdAndUpdate(
            campaign._id,
            { 
              paymentDetails,
              budgetPaymentPending: true,
            },
            { new: true }
          );

          return res.status(200).json(
            new ApiResponse(
              200,
              {
                assignment,
                paymentStatus: "payment_required",
                razorpayOrder: {
                  orderId: (order.data as any).orderId,
                  amount: amountDueNow,
                  currency: snapshot.currency,
                  campaignBudget: amountToPay,
                  coinDiscountApplied: coinDiscountCoins > 0,
                  coinDiscountAmount,
                },
              },
              "Budget payment required to approve acceptor. Complete payment to finalize approval."
            )
          );
        } catch (err) {
          console.error("Error creating budget payment order:", err);
          next(err);
          return;
        }
      } else {
        // SUBSEQUENT ACCEPTOR: Budget already paid, approve immediately
        assignment.status = "accepted";
        if (notes) {
          assignment.reviewNotes = notes;
        }
        await assignment.save();

        // Enable direct messaging
        await Campaign.findByIdAndUpdate(
          assignment.campaign,
          { directMessage: "allowed" },
          { new: true }
        );

        return res.status(200).json(
          new ApiResponse(
            200,
            assignment,
            "Acceptor approved. Budget payment already processed for first acceptor."
          )
        );
      }
    } catch (err) {
      next(err);
    }
  }


  /**
   * Approve delivery and distribute payments to acceptors
   */
  // static async markContentDelivered(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ) {
  //   try {
  //     const user = (req as any).user;
  //     const { campaignId } = req.params;

  //     if (!user?._id) {
  //       return res.status(401).json(new ApiError(401, "Unauthorized"));
  //     }

  //     // Map user._id to profile _id
  //     let profileId = null;
  //     if (user.role === "influencer") {
  //       const influencer = await Influencer.findOne({ userId: user._id });
  //       if (!influencer) return res.status(400).json(new ApiError(400, "Influencer profile not found"));
  //       profileId = influencer._id;
  //     } else if (user.role === "videographer") {
  //       const videographer = await Videographer.findOne({ userId: user._id });
  //       if (!videographer) return res.status(400).json(new ApiError(400, "Videographer profile not found"));
  //       profileId = videographer._id;
  //     } else if (user.role === "brand") {
  //       const brand = await Brand.findOne({ userId: user._id });
  //       if (!brand) return res.status(400).json(new ApiError(400, "Brand profile not found"));
  //       profileId = brand._id;
  //     } else {
  //       return res.status(400).json(new ApiError(400, "Unsupported user role"));
  //     }

  //     // Find assignment for this campaign and acceptor profile
  //     const assignment = await CampaignAssignment.findOne({
  //       campaign: new mongoose.Types.ObjectId(campaignId),
  //       acceptorId: profileId,
  //     });

  //     if (!assignment) {
  //       return res.status(404).json(new ApiError(404, "Assignment not found"));
  //     }

  //     // Verify assignment is in "accepted" status
  //     if (assignment.status !== "accepted") {
  //       return res.status(400).json(new ApiError(400, `Cannot mark delivered. Current status: ${assignment.status}`));
  //     }

  //     // Update assignment status to "delivered"
  //     assignment.status = "delivered";
  //     assignment.contentDeliveredAt = new Date();
  //     await assignment.save();

  //     return res.status(200).json(
  //       new ApiResponse(200, assignment, "Content marked as delivered. Creator will review in chat.")
  //     );
  //   } catch (err) {
  //     next(err);
  //   }
  // }

  /**
   * Creator approves individual acceptor's content
   */
  // static async approveContent(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ) {
  //   try {
  //     const user = (req as any).user;
  //     const { campaignId } = req.params;
  //     const { acceptorId, approvalStatus, approvalNotes } = req.body;

  //     if (!user?._id) {
  //       return res.status(401).json(new ApiError(401, "Unauthorized"));
  //     }

  //     // Validate approvalStatus
  //     if (!["approved", "rejected"].includes(approvalStatus)) {
  //       return res.status(400).json(new ApiError(400, "Invalid approvalStatus. Must be 'approved' or 'rejected'"));
  //     }

  //     if (!acceptorId) {
  //       return res.status(400).json(new ApiError(400, "acceptorId is required"));
  //     }

  //     // Get campaign and verify user is creator
  //     const campaign = await Campaign.findById(campaignId);
  //     if (!campaign) {
  //       return res.status(404).json(new ApiError(404, "Campaign not found"));
  //     }

  //     const canManage = await canManageCampaign(user, campaign);
  //     if (!canManage) {
  //       return res.status(403).json(new ApiError(403, "Only creator can approve content"));
  //     }

  //     // Find the assignment
  //     const assignment = await CampaignAssignment.findOne({
  //       campaign: new mongoose.Types.ObjectId(campaignId),
  //       acceptorId: new mongoose.Types.ObjectId(acceptorId),
  //     });

  //     if (!assignment) {
  //       return res.status(404).json(new ApiError(404, "Assignment not found for this acceptor"));
  //     }

  //     // Verify assignment is in "delivered" status
  //     if (assignment.status !== "delivered") {
  //       return res.status(400).json(new ApiError(400, `Cannot approve. Current status: ${assignment.status}`));
  //     }

  //     // Update assignment based on approval status
  //     if (approvalStatus === "approved") {
  //       assignment.status = "content_approved";
  //       assignment.contentApprovedAt = new Date();
  //       assignment.contentApprovedBy = new mongoose.Types.ObjectId(user._id);
  //       assignment.contentApprovalNotes = approvalNotes;

  //       // Add acceptor to campaign's contentApprovedAcceptors list
  //       if (!campaign.contentApprovedAcceptors) {
  //         campaign.contentApprovedAcceptors = [];
  //       }
  //       if (!campaign.contentApprovedAcceptors.includes(new mongoose.Types.ObjectId(acceptorId))) {
  //         campaign.contentApprovedAcceptors.push(new mongoose.Types.ObjectId(acceptorId));
  //       }
  //     } else if (approvalStatus === "rejected") {
  //       assignment.status = "content_rejected";
  //       assignment.contentApprovedAt = new Date();
  //       assignment.contentApprovedBy = new mongoose.Types.ObjectId(user._id);
  //       assignment.contentApprovalNotes = approvalNotes;

  //       // Remove from approved list if exists
  //       if (campaign.contentApprovedAcceptors) {
  //         campaign.contentApprovedAcceptors = campaign.contentApprovedAcceptors.filter(
  //           (id: mongoose.Types.ObjectId) => String(id) !== String(acceptorId)
  //         );
  //       }
  //     }

  //     await assignment.save();
  //     await campaign.save();

  //     return res.status(200).json(
  //       new ApiResponse(
  //         200,
  //         assignment,
  //         `Content ${approvalStatus === "approved" ? "approved" : "rejected"} successfully`
  //       )
  //     );
  //   } catch (err) {
  //     next(err);
  //   }
  // }

  /**
   * Final approval and payment distribution to only approved acceptors
   */
  // static async finalApproveDelivery(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ) {
  //   try {
  //     const user = (req as any).user;
  //     const { campaignId } = req.params;
  //     const { finalApprovalNotes } = req.body;

  //     if (!user?._id) {
  //       return res.status(401).json(new ApiError(401, "Unauthorized"));
  //     }

  //     // Get campaign and verify user is creator
  //     const campaign = await Campaign.findById(campaignId);
  //     if (!campaign) {
  //       return res.status(404).json(new ApiError(404, "Campaign not found"));
  //     }

  //     const canManage = await canManageCampaign(user, campaign);
  //     if (!canManage) {
  //       return res.status(403).json(new ApiError(403, "Only creator can approve delivery"));
  //     }

  //     // Get all assignments for this campaign
  //     const allAssignments = await CampaignAssignment.find({
  //       campaign: new mongoose.Types.ObjectId(campaignId),
  //     });

  //     // Filter only content_approved acceptors
  //     const approvedAssignments = allAssignments.filter(
  //       (a) => a.status === "content_approved"
  //     );

  //     if (approvedAssignments.length === 0) {
  //       return res.status(400).json(
  //         new ApiError(400, "No approved acceptors to distribute payment to. Please approve at least one acceptor's content.")
  //       );
  //     }

  //     // Calculate per acceptor amount
  //     const totalBudget = Number(campaign.budget) || 0;
  //     const perAcceptorAmount = Number((totalBudget / approvedAssignments.length).toFixed(2));

  //     // Distribute payments to approved acceptors only
  //     const transactions = [];

  //     for (const assignment of approvedAssignments) {
  //       try {
  //         // Get or create wallet for acceptor
  //         let wallet = await Wallet.findOne({ userId: assignment.acceptorId });

  //         if (!wallet) {
  //           // Create new wallet if it doesn't exist
  //           wallet = await Wallet.create({
  //             userId: assignment.acceptorId,
  //             balance: perAcceptorAmount,
  //             coins: 0,
  //             transactions: [
  //               {
  //                 type: "credit",
  //                 source: "campaign_payment",
  //                 amount: perAcceptorAmount,
  //                 currency: "INR",
  //                 meta: {
  //                   campaignId: campaignId,
  //                   assignmentId: assignment._id.toString(),
  //                 },
  //                 createdAt: new Date(),
  //               },
  //             ],
  //           });
  //         } else {
  //           // Update existing wallet - add to balance and transaction history
  //           wallet.balance = (wallet.balance || 0) + perAcceptorAmount;
  //           wallet.transactions.push({
  //             type: "credit",
  //             source: "campaign_payment",
  //             amount: perAcceptorAmount,
  //             currency: "INR",
  //             meta: {
  //               campaignId: campaignId,
  //               assignmentId: assignment._id.toString(),
  //             },
  //             createdAt: new Date(),
  //           });
  //           await wallet.save();
  //         }

  //         transactions.push({
  //           assignmentId: assignment._id,
  //           acceptorId: assignment.acceptorId,
  //           acceptorName: assignment.acceptorName || "Unknown",
  //           amount: perAcceptorAmount,
  //           status: "credited",
  //           creditedAt: new Date(),
  //         });
  //       } catch (paymentErr) {
  //         console.error(`Failed to credit wallet for acceptor ${assignment.acceptorId}:`, paymentErr);
  //       }
  //     }

  //     // Update campaign to mark as completed
  //     campaign.status = "completed";
  //     campaign.finalApprovedAt = new Date();
  //     campaign.finalApprovalNotes = finalApprovalNotes;
  //     await campaign.save();

  //     // Send completion notification
  //     await notifyCampaignCompleted({ campaignId: String(campaign._id) });

  //     return res.status(200).json(
  //       new ApiResponse(
  //         200,
  //         {
  //           campaignId: campaign._id,
  //           status: "completed",
  //           finalApprovedAt: campaign.finalApprovedAt,
  //           approvedAcceptorsCount: approvedAssignments.length,
  //           perAcceptorAmount,
  //           totalAmountDistributed: perAcceptorAmount * approvedAssignments.length,
  //           transactions,
  //           notApprovedCount: allAssignments.length - approvedAssignments.length,
  //           message: `Campaign completed! Payment of ₹${perAcceptorAmount} distributed to ${approvedAssignments.length} approved acceptor(s)`,
  //         },
  //         "Delivery approved and payments distributed to approved acceptors"
  //       )
  //     );
  //   } catch (err) {
  //     next(err);
  //   }
  // }

  /**
   * Approve delivery and distribute payments to acceptors
   */
  // static async approveDelivery(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ) {
  //   try {
  //     const user = (req as any).user;
  //     const { campaignId } = req.params;
  //     const { approvalNotes } = req.body;

  //     if (!user?._id) {
  //       return res.status(401).json(new ApiError(401, "Unauthorized"));
  //     }

  //     // Get campaign
  //     const campaign = await Campaign.findById(campaignId);
  //     if (!campaign) {
  //       return res.status(404).json(new ApiError(404, "Campaign not found"));
  //     }

  //     // Verify user is creator
  //     const canManage = await canManageCampaign(user, campaign);
  //     if (!canManage) {
  //       return res.status(403).json(new ApiError(403, "Forbidden"));
  //     }

  //     // Get creator ID for payment distribution
  //     const creator = await resolveCreator(user, {});
  //     if (!creator) {
  //       return res.status(400).json(new ApiError(400, "Unable to determine creator"));
  //     }

  //     // Validate that there are accepted acceptors
  //     // Handle both profile IDs and user IDs for acceptors
  //     let validAcceptors = (campaign.acceptors || []).filter(
  //       (acc: any) => acc.status === "accepted"
  //     );

  //     // If no acceptors found in campaign.acceptors, check CampaignAssignment
  //     if (validAcceptors.length === 0) {
  //       const assignments = await CampaignAssignment.find({
  //         campaign: new mongoose.Types.ObjectId(campaignId),
  //         status: "accepted",
  //       }).lean();

  //       if (assignments.length === 0) {
  //         return res.status(400).json(
  //           new ApiError(400, "No accepted acceptors found to distribute payment to. Please ensure acceptors have confirmed their acceptance.")
  //         );
  //       }

  //       // If acceptors exist in CampaignAssignment but not in campaign.acceptors,
  //       // sync them before proceeding
  //       for (const assignment of assignments) {
  //         const existingIndex = campaign.acceptors?.findIndex(
  //           (acc: any) => String(acc.acceptorId) === String(assignment.acceptorId)
  //         );

  //         if (existingIndex === undefined || existingIndex < 0) {
  //           // Add missing acceptor info
  //           const acceptorInfo: any = {
  //             acceptorId: assignment.acceptorId,
  //             acceptorRole: assignment.acceptorRole,
  //             status: "accepted",
  //             acceptedAt: assignment.acceptedAt || new Date(),
  //           };

  //           // Get acceptor's profile info
  //           if (assignment.acceptorRole === "influencer" || assignment.acceptorRole === "videographer") {
  //             const profile = await Influencer.findById(assignment.acceptorId).lean();
  //             if (profile) {
  //               // Get user info for name and avatar
  //               const user = await User.findById(profile.userId).lean();
  //               if (user) {
  //                 acceptorInfo.acceptorName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username;
  //                 acceptorInfo.acceptorProfileImage = user.avatar;
  //               }
  //             }
  //           } else if (assignment.acceptorRole === "brand") {
  //             const profile = await Brand.findById(assignment.acceptorId).lean();
  //             if (profile) {
  //               acceptorInfo.acceptorName = profile.companyName;
  //               acceptorInfo.acceptorProfileImage = profile.logo;
  //             }
  //           }

  //           if (!campaign.acceptors) campaign.acceptors = [];
  //           campaign.acceptors.push(acceptorInfo);
  //         }
  //       }

  //       await campaign.save();
  //       validAcceptors = campaign.acceptors || [];
  //     }

  //     if (validAcceptors.length === 0) {
  //       return res.status(400).json(
  //         new ApiError(400, "No accepted acceptors to distribute payment to")
  //       );
  //     }

  //     // Distribute payments to acceptors
  //     const result = await CampaignPaymentService.distributePaymentsToAcceptors(
  //       new mongoose.Types.ObjectId(campaignId),
  //       new mongoose.Types.ObjectId(creator.creatorId)
  //     );

  //     // Update campaign status if needed
  //     campaign.status = "completed";
  //     if (approvalNotes) {
  //       (campaign as any).approvalNotes = approvalNotes;
  //     }
  //     await campaign.save();
  //     await notifyCampaignCompleted({ campaignId: String(campaign._id) });

  //     return res
  //       .status(200)
  //       .json(
  //         new ApiResponse(200, result, "Delivery approved and payments distributed")
  //       );
  //   } catch (err) {
  //     next(err);
  //   }
  // }

 

  /* -------------------- CAMPAIGN CANCELLATION -------------------- */
  /**
   * Creator cancels a pending campaign and requests refund
   * Status: pending → cancelled
   * Admin will then process refund and mark as "refunded"
   */
  static async cancelCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      const { id: campaignId } = req.params;
      const { reason } = req.body;

      if (!user?._id) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Get campaign
      const campaign = await campaignService.getById(campaignId, false);
      if (!campaign) {
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      }

      // Verify user is creator
      const canManage = await canManageCampaign(user, campaign);
      if (!canManage) {
        return res.status(403).json(new ApiError(403, "Only creator can cancel campaign"));
      }

      // Only allow cancellation if campaign is in pending status
      if (campaign.status !== "pending") {
        return res.status(400).json(
          new ApiError(400, `Campaign cannot be cancelled. Current status: ${campaign.status}. Only pending campaigns can be cancelled.`)
        );
      }

      // Update campaign status to cancelled
      const updatedCampaign = await campaignService.updateById(campaignId, {
        status: "cancelled",
        cancellation: {
          cancelledAt: new Date(),
          cancellationReason: reason || "Creator requested cancellation",
          cancelledBy: user._id,
        },
      });

      return res.status(200).json(
        new ApiResponse(200, updatedCampaign, "Campaign cancelled successfully. Refund will be processed by admin.")
      );
    } catch (err) {
      next(err);
    }
  }
}
