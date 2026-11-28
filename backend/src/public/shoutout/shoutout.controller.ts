// ACCEPTOR: approve shoutout work (celebrity only)
export async function acceptorApprove(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user?._id;
    const { id } = req.params;
    if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

    // Get shoutout
    const shoutout = await shoutoutService.getById(id, false);
    if (!shoutout) return res.status(404).json(new ApiError(404, "Shoutout not found"));

    // Only acceptor (shoutoutForId) or user with matching role can approve
    const userRole = (req as any).user?.role;
    const isAssignedAcceptor = String(shoutout.shoutoutForId) === String(userId);
    const isRoleAllowed = userRole && shoutout.targetUserType && userRole.toLowerCase() === String(shoutout.targetUserType).toLowerCase();
    if (!isAssignedAcceptor && !isRoleAllowed) {
      return res.status(403).json(new ApiError(403, "Only assigned acceptor or user with matching role can approve"));
    }

    // Update acceptorApproval
    const updated = await shoutoutService.updateById(id, { acceptorApproval: "approved" });

    // If both approvals are approved, mark completed and trigger payment
    if (updated.creatorApproval === "approved" && updated.acceptorApproval === "approved") {
      await shoutoutService.updateById(id, { status: "completed" });
      // Payment logic (same as campaign)
      if (updated.shoutoutForId) {
        const payout = RazorpayService.calculatePaymentBreakdown(updated.budget || 0);
        await PaymentService.adjustBalance({
          userId: updated.shoutoutForId as unknown as mongoose.Types.ObjectId,
          type: "credit",
          amount: payout.sellerPayout,
          source: "shoutout",
          meta: { shoutoutId: updated._id, platformFee: payout.platformFee },
        });
      }
    }

    return res.status(200).json(new ApiResponse(200, updated, "Acceptor approved work"));
  } catch (error) {
    next(error);
  }
}

// CREATOR: approve shoutout work (creator only)
export async function creatorApprove(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user?._id;
    const { id } = req.params;
    if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

    // Get shoutout
    const shoutout = await shoutoutService.getById(id, false);
    if (!shoutout) return res.status(404).json(new ApiError(404, "Shoutout not found"));

    // Only creator can approve
    if (String(shoutout.creatorId) !== String(userId)) {
      return res.status(403).json(new ApiError(403, "Only creator can approve"));
    }

    // Update creatorApproval
    const updated = await shoutoutService.updateById(id, { creatorApproval: "approved" });

    // If both approvals are approved, mark completed and trigger payment
    if (updated.creatorApproval === "approved" && updated.acceptorApproval === "approved") {
      await shoutoutService.updateById(id, { status: "completed" });
      // Payment logic (same as campaign)
      if (updated.shoutoutForId) {
        const payout = RazorpayService.calculatePaymentBreakdown(updated.budget || 0);
        await PaymentService.adjustBalance({
          userId: updated.shoutoutForId as unknown as mongoose.Types.ObjectId,
          type: "credit",
          amount: payout.sellerPayout,
          source: "shoutout",
          meta: { shoutoutId: updated._id, platformFee: payout.platformFee },
        });
      }
    }

    return res.status(200).json(new ApiResponse(200, updated, "Creator approved work"));
  } catch (error) {
    next(error);
  }
}
import mongoose from "mongoose";
import { PipelineStage } from "mongoose";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import Shoutout, {
  IShoutout,
  ShoutoutApplication,
} from "../../modals/shoutout.model";
import { RazorpayService } from "../../config/razorpay";
import { User, UserRole, UserStatus } from "../../modals/user.model";
import { Request, Response, NextFunction } from "express";
import { PaymentService } from "../../services/payment.service";
import { CommonService } from "../../services/common.services";
import { ShoutoutService } from "../../services/shoutout.service";
import { RewardService } from "../../services/reward.service";
import Influencer from "../../modals/influencer.model";
import Videographer from "../../modals/videographer.model";
import { PlatformPricingSettingsService } from "../../services/platformPricingSettings.service";
import {
  TransactionSource,
  TransactionType,
} from "../../modals/rewardTransaction.model";
import { TransactionService } from "../../services/transaction.service";

const shoutoutService = new CommonService(Shoutout);
const userService = new CommonService(User);
const influencerService = new CommonService(Influencer);
const videographerService = new CommonService(Videographer);
const applicationService = new CommonService(ShoutoutApplication);

const ensureNotExpired = (shoutout: any) => {
  if (shoutout?.deadline && shoutout.deadline.getTime() < Date.now()) {
    shoutout.status = "expired";
    return false;
  }
  return true;
};

const buildShoutoutForDisplayName = (path: string) => ({
  $ifNull: [
    `${path}.firstName`,
    {
      $ifNull: [
        `${path}.username`,
        { $ifNull: [`${path}.email`, "Unknown"] },
      ],
    },
  ],
});

const getShoutoutForResolutionStages = (): PipelineStage[] => [
  {
    $lookup: {
      from: "users",
      localField: "shoutoutForId",
      foreignField: "_id",
      as: "shoutoutForUser",
    },
  },
  {
    $lookup: {
      from: "influencers",
      let: { shoutoutForId: "$shoutoutForId" },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$_id", "$$shoutoutForId"] },
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $unwind: {
            path: "$user",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            firstName: "$user.firstName",
            username: "$user.username",
            email: "$user.email",
            mobile: "$user.mobile",
            avatar: "$user.avatar",
          },
        },
      ],
      as: "shoutoutForInfluencerUser",
    },
  },
  {
    $lookup: {
      from: "videographers",
      let: { shoutoutForId: "$shoutoutForId" },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$_id", "$$shoutoutForId"] },
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $unwind: {
            path: "$user",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            firstName: "$user.firstName",
            username: "$user.username",
            email: "$user.email",
            mobile: "$user.mobile",
            avatar: "$user.avatar",
          },
        },
      ],
      as: "shoutoutForVideographerUser",
    },
  },
  {
    $lookup: {
      from: "brands",
      let: { shoutoutForId: "$shoutoutForId" },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$_id", "$$shoutoutForId"] },
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $unwind: {
            path: "$user",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            firstName: "$user.firstName",
            username: "$user.username",
            email: "$user.email",
            mobile: "$user.mobile",
            avatar: "$user.avatar",
          },
        },
      ],
      as: "shoutoutForBrandUser",
    },
  },
  {
    $addFields: {
      shoutoutForResolvedUser: {
        $ifNull: [
          { $arrayElemAt: ["$shoutoutForUser", 0] },
          {
            $ifNull: [
              { $arrayElemAt: ["$shoutoutForInfluencerUser", 0] },
              {
                $ifNull: [
                  { $arrayElemAt: ["$shoutoutForVideographerUser", 0] },
                  { $arrayElemAt: ["$shoutoutForBrandUser", 0] },
                ],
              },
            ],
          },
        ],
      },
    },
  },
  {
    $addFields: {
      shoutoutForAvatar: "$shoutoutForResolvedUser.avatar",
      shoutoutForName: buildShoutoutForDisplayName("$shoutoutForResolvedUser"),
      shoutoutForEmail: "$shoutoutForResolvedUser.email",
      shoutoutForMobile: "$shoutoutForResolvedUser.mobile",
    },
  },
  {
    $unset: [
      "shoutoutForUser",
      "shoutoutForInfluencerUser",
      "shoutoutForVideographerUser",
      "shoutoutForBrandUser",
      "shoutoutForResolvedUser",
    ],
  },
];

const getAdminAggregationStages = (): PipelineStage[] => [
  {
    $lookup: {
      from: "users",
      localField: "creatorId",
      foreignField: "_id",
      as: "creator",
    },
  },
  { $unwind: { path: "$creator", preserveNullAndEmptyArrays: true } },
  ...getShoutoutForResolutionStages(),
  {
    $project: {
      _id: 1,
      budget: 1,
      status: 1,
      occasion: 1,
      shoutoutForId: 1,
      creatorRole: 1,
      targetUserType: 1,
      deadline: 1,
      paymentStatus: 1,
      revisions: 1,
      createdAt: 1,
      name: 1,
      mode: 1,
      message: 1,
      shoutoutType: 1,
      // Payment details fields
      "paymentDetails.platformFee": 1,
      "paymentDetails.baseAmount": 1,
      "paymentDetails.amountPaid": 1,
      "paymentDetails.amountDueNow": 1,
      "paymentDetails.coinDiscountAmount": 1,
      "paymentDetails.coinDiscountCoins": 1,
      "paymentDetails.coinDiscountStatus": 1,
      "paymentDetails.currency": 1,
      "paymentDetails.status": 1,
      "paymentDetails.orderId": 1,
      "paymentDetails.razorpayOrderId": 1,
      "paymentDetails.razorpayPaymentId": 1,
      "paymentDetails.paidAt": 1,
      creator: {
        name: buildShoutoutForDisplayName("$creator"),
        email: "$creator.email",
        mobile: "$creator.mobile",
      },
      shoutoutFor: {
        name: "$shoutoutForName",
        avatar: "$shoutoutForAvatar",
        email: "$shoutoutForEmail",
        mobile: "$shoutoutForMobile",
      },
    },
  },
];

export class ShoutoutController {
  static async getPricingSettings(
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
            shoutout: snapshot.shoutout,
          },
          "Shoutout pricing settings fetched",
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  // CREATE SHOUTOUT (any user/brand can create)
  static async createShoutout(req: Request, res: Response, next: NextFunction) {
    try {
      const creatorId = (req as any).user?._id;

      console.log(req.body);
      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Fetch user to get their role
      let creator;
      try {
        creator = await userService.getById(creatorId, false, { lean: true });
      } catch (err) {
        return res.status(404).json(new ApiError(404, "User not found"));
      }

      // Map user role to the shoutout schema enum.
      // The shoutout model stores general users as "user", not "general_user".
      const creatorRole: "brand" | "user" | "influencer" | "videographer" =
        creator.role === UserRole.BRAND
          ? "brand"
          : creator.role === UserRole.INFLUENCER
            ? "influencer"
            : creator.role === UserRole.VIDEOGRAPHER
              ? "videographer"
              : "user";

      // Call service with all business logic
      const shoutout = await ShoutoutService.createShoutout(
        creatorId,
        creatorRole,
        req.body
      );

      return res
        .status(201)
        .json(new ApiResponse(201, shoutout, "Shoutout created successfully"));
    } catch (error) {
      next(error);
    }
  }

  // USER: create payment order (Razorpay)
  static async createPaymentOrder(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      const { shoutoutId, paymentType = "commission", applySpinCredits = true } = req.body;

      // Validate paymentType
      if (!["commission", "budget"].includes(paymentType)) {
        return res.status(400).json(new ApiError(400, "Invalid paymentType. Must be 'commission' or 'budget'"));
      }

      // Get shoutout
      let shoutout;
      try {
        shoutout = await shoutoutService.getById(shoutoutId, false);
        if (!shoutout) {
          return res.status(404).json(new ApiError(404, "Shoutout not found"));
        }
      } catch (err) {
        return res.status(404).json(new ApiError(404, "Shoutout not found"));
      }

      // Verify creator ownership
      if (String(shoutout.creatorId) !== String(userId)) {
        return res.status(403).json(new ApiError(403, "Only creator can proceed with payment"));
      }

      if (!ensureNotExpired(shoutout)) {
        await shoutoutService.updateById(shoutoutId, { status: "expired" });
        return res.status(400).json(new ApiError(400, "Shoutout expired"));
      }

      const baseAmount = Number(shoutout.budget) || 0;
      const snapshot = PlatformPricingSettingsService.getSnapshot();
      let amountToPay = 0;
      let breakdown: any = {};

      // Determine what to pay based on paymentType
      let gstBreakdown: any = null;
      if (paymentType === "commission") {
        // Commission payment - only when creating shoutout
        if ((shoutout as any).commissionPaymentStatus === "paid") {
          return res.status(400).json(new ApiError(400, "Commission already paid"));
        }
        breakdown = PlatformPricingSettingsService.calculateShoutoutBreakdown(baseAmount);
        gstBreakdown = PlatformPricingSettingsService.calculateGstBreakdown(
          breakdown.platformFee,
        );
        amountToPay = gstBreakdown.totalAmount;
      } else if (paymentType === "budget") {
        // Budget payment - when acceptor accepts (will add condition later)
        if ((shoutout as any).budgetPaymentStatus === "paid") {
          return res.status(400).json(new ApiError(400, "Budget already paid"));
        }
        gstBreakdown = PlatformPricingSettingsService.calculateGstBreakdown(baseAmount);
        amountToPay = gstBreakdown.totalAmount; // Full budget plus GST for acceptor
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
            source: TransactionSource.CHECKOUT_SHOUTOUT,
            bucket: "spin",
            referenceId: String(shoutout._id),
            metadata: {
              shoutoutId: String(shoutout._id),
              paymentType,
              amount: amountToPay,
              coinDiscountCoins,
              coinDiscountAmount,
              currency: snapshot.currency,
            },
            idempotencyKey: `checkout:shoutout:${String(shoutout._id)}:${paymentType}:debit`,
          },
          (req as any).mongoSession,
        );
      }

      const paymentDetails = {
        ...(shoutout.paymentDetails || {}),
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

        // Update shoutout payment status based on paymentType
        if (paymentType === "commission") {
          updateData.commissionPaymentStatus = "paid";
          updateData.commissionPaymentPaidAt = new Date();
        } else if (paymentType === "budget") {
          updateData.budgetPaymentStatus = "paid";
          updateData.budgetPaymentPaidAt = new Date();
        }

        const updatedShoutout = await shoutoutService.updateById(shoutoutId, updateData);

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
              shoutout: updatedShoutout,
            },
            `${paymentType === "commission" ? "Commission" : "Budget"} covered by reward coins`,
          ),
        );
      }

      const order = await RazorpayService.createOrder(
        amountDueNow,
        (shoutout._id as any).toString?.() || String(shoutout._id),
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
              referenceId: String(shoutout._id),
              metadata: {
                shoutoutId: String(shoutout._id),
                reason: "razorpay_order_creation_failed",
                paymentType,
                coinDiscountCoins,
                coinDiscountAmount,
              },
              idempotencyKey: `checkout:shoutout:${String(shoutout._id)}:${paymentType}:refund`,
            },
            (req as any).mongoSession,
          );
        }
        return res
          .status(500)
          .json(new ApiError(500, order.message || "Failed to create order"));
      }

      paymentDetails.orderId = (order.data as any).orderId;
      paymentDetails.status = "created";

      // Update using CommonService
      await shoutoutService.updateById(shoutoutId, {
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
              requiresPayment: true,
            },
            `Order created for ${paymentType === "commission" ? "commission" : "budget"} payment`,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // USER: verify payment (Razorpay)
  static async verifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      const {
        shoutoutId,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        paymentType = "commission",
      } = req.body;

      // Validate paymentType
      if (!["commission", "budget"].includes(paymentType)) {
        return res.status(400).json(new ApiError(400, "Invalid paymentType. Must be 'commission' or 'budget'"));
      }

      // Get shoutout
      let shoutout;
      try {
        shoutout = await shoutoutService.getById(shoutoutId, false);
      } catch (err) {
        return res.status(404).json(new ApiError(404, "Shoutout not found"));
      }

      if (String(shoutout.creatorId) !== String(userId)) {
        return res.status(404).json(new ApiError(404, "Shoutout not found"));
      }

      if (!ensureNotExpired(shoutout)) {
        await shoutout.save();
        return res.status(400).json(new ApiError(400, "Shoutout expired"));
      }

      const storedOrderId = shoutout.paymentDetails?.orderId?.toString?.() || "";
      if (storedOrderId && storedOrderId !== razorpayOrderId) {
        return res
          .status(400)
          .json(new ApiError(400, "Payment order mismatch"));
      }

      // Verify payment signature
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

      // Build update data based on paymentType
      const updateData: any = {
        paymentDetails: {
          ...(shoutout.paymentDetails || {}),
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
        // Keep paymentStatus for backward compatibility
        updateData.paymentStatus = "paid";
      } else if (paymentType === "budget") {
        updateData.budgetPaymentStatus = "paid";
        updateData.budgetPaymentPaidAt = new Date();
        updateData.budgetPaymentPending = false;
      }

      // Update shoutout
      const updated = await shoutoutService.updateById(shoutoutId, updateData);

      // CREATE TRANSACTION RECORD
      try {
        const amount = Number(shoutout.paymentDetails?.amountDueNow) || 
                      Number(shoutout.budget) || 0;
        
        const txn = await TransactionService.createPaymentTransaction({
          userId,
          shoutoutId,
          amount,
          type: "shoutout_payment",
          source: "shoutout",
          paymentMethod: "razorpay",
          razorpayOrderId,
          razorpayPaymentId,
          breakdown: shoutout.paymentDetails?.breakdown,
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

      const successMessage = paymentType === "commission" 
        ? "Commission payment verified, awaiting creator approval for acceptor"
        : "Budget payment verified, acceptor can now proceed with recording";

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            {
              shoutout: updated,
              paymentType,
              paymentStatus: "verified",
            },
            successMessage,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // RAZORPAY WEBHOOK: payment captured / order paid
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

      const shoutout = await Shoutout.findOne({
        $or: [
          { "paymentDetails.orderId": orderId },
          { "paymentDetails.razorpayOrderId": orderId },
        ],
      });

      if (!shoutout) {
        return res
          .status(200)
          .json(new ApiResponse(200, { ignored: true, orderId }, "Shoutout not found for webhook"));
      }

      if (shoutout.paymentStatus === "paid") {
        return res
          .status(200)
          .json(new ApiResponse(200, shoutout, "Webhook already processed"));
      }

      const paymentEntity = payload?.payload?.payment?.entity || {};
      const updated = await shoutoutService.updateById(String(shoutout._id), {
        paymentStatus: "paid",
        status: "pending",
        paymentDetails: {
          ...(shoutout as any).paymentDetails,
          orderId,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentEntity?.id,
          razorpaySignature: signature,
          amountPaid:
            typeof paymentEntity?.amount === "number"
              ? paymentEntity.amount / 100
              : (shoutout as any)?.paymentDetails?.amountPaid,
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

  // USER: get by id
  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?._id;

      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Call service to handle access control
      const doc = await ShoutoutService.getShoutoutById(id, userId);

      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Shoutout fetched"));
    } catch (error) {
      next(error);
    }
  }

  // INFLUENCER/VIDEOGRAPHER: get all shoutouts assigned to me (status filter via query params)
  static async getMyAssignedShoutouts(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Call service to handle validation and fetching
      const result = await ShoutoutService.getMyAssignedShoutouts(
        userId,
        req.query
      );

      return res
        .status(200)
        .json(new ApiResponse(200, result, "My assigned shoutouts fetched"));
    } catch (error) {
      next(error);
    }
  }

  // INFLUENCER/VIDEOGRAPHER: accept shoutout
  static async accept(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      const { id } = req.params;

      // Call service with all business logic
      const updated = await ShoutoutService.acceptShoutout(userId, id);

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Shoutout accepted successfully"));
    } catch (error) {
      next(error);
    }
  }

  // INFLUENCER/VIDEOGRAPHER: reject shoutout
  static async reject(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      const { id } = req.params;

      // Call service with all business logic
      const updated = await ShoutoutService.rejectShoutout(userId, id);

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Shoutout rejected successfully"));
    } catch (error) {
      next(error);
    }
  }

  // INFLUENCER/VIDEOGRAPHER: submit work/video for accepted shoutout
  static async submitWork(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      const { id } = req.params;

      // Handle both direct URL and uploaded file array from S3 middleware
      let videoUrl = req.body?.videoUrl || req.body?.video || req.body?.link;
      
      // If videoUrl is an array (from S3 upload), extract the URL
      if (Array.isArray(videoUrl) && videoUrl.length > 0) {
        videoUrl = videoUrl[0].url;
      }
      
      if (!videoUrl)
        return res.status(400).json(new ApiError(400, "videoUrl is required"));

      // Call service with all business logic
      const updated = await ShoutoutService.submitWork(userId, id, videoUrl);

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Work submitted successfully"));
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: approve submitted work (mark as completed)
  static async approveWork(req: Request, res: Response, next: NextFunction) {
    try {
      const creatorId = (req as any).user?._id;
      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const { id } = req.params;

      // Call service with all business logic
      const updated = await ShoutoutService.approveWork(creatorId, id);

      // Credit shoutoutForId user's wallet (payment logic kept in controller)
      const shoutout = await shoutoutService.getById(id, false);
      if (shoutout && shoutout.shoutoutForId) {
        const payout = RazorpayService.calculatePaymentBreakdown(
          shoutout.budget || 0,
        );
        await PaymentService.adjustBalance({
          userId: shoutout.shoutoutForId as unknown as mongoose.Types.ObjectId,
          type: "credit",
          amount: payout.sellerPayout,
          source: "shoutout",
          meta: { shoutoutId: shoutout._id, platformFee: payout.platformFee },
        });
      }

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Work approved and completed"));
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: request revision on submitted work
  static async requestRevision(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const creatorId = (req as any).user?._id;
      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const { id } = req.params;
      const revisionNotes = req.body?.note || req.body?.reason;

      // Call service with all business logic
      const updated = await ShoutoutService.requestRevision(
        creatorId,
        id,
        revisionNotes
      );

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Revision requested"));
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: get my created shoutouts
  static async getMyCreatedShoutouts(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const creatorId = (req as any).user?._id;
      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const result = await shoutoutService.getAll(
        {
          ...req.query,
          creatorId,
          paymentStatus: { $in: ["paid", "refunded"] },
        },
        getShoutoutForResolutionStages(),
      );
      return res
        .status(200)
        .json(new ApiResponse(200, result, "My created shoutouts fetched"));
    } catch (error) {
      next(error);
    }
  }

  // USER: Get all available general shoutouts for applicant
  static async getAvailableGeneralShoutouts(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Call service to handle validation and fetching with application status
      const response = await ShoutoutService.getAvailableGeneralShoutouts(
        userId,
        req.query
      );

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            response,
            "Available shoutouts fetched successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // USER: Get all public shoutouts (filtered by query params)
  static async getAllPublicShoutouts(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;

      // Call service to handle public shoutouts fetching with application status
      const response = await ShoutoutService.getAllPublicShoutouts(
        userId,
        req.query
      );

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            response,
            "Public shoutouts fetched successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // ==================== GENERAL SHOUTOUT ENDPOINTS ====================

  // USER: apply for general shoutout
  static async applyForShoutout(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const applicantId = (req as any).user?._id;
      const { id: shoutoutId } = req.params;

      if (!applicantId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Call service with all business logic
      const application = await ShoutoutService.applyForShoutout(
        applicantId,
        shoutoutId
      );

      return res
        .status(201)
        .json(
          new ApiResponse(
            201,
            application,
            "Application submitted successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: get all applications for a shoutout
  static async getShoutoutApplications(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const creatorId = (req as any).user?._id;
      const { id: shoutoutId } = req.params;

      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Call service to handle creator verification and fetching applications
      const applications = await ShoutoutService.getShoutoutApplications(
        creatorId,
        shoutoutId
      );

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            applications,
            "Applications fetched successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: accept application
  static async acceptApplication(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const creatorId = (req as any).user?._id;
      const { applicationId } = req.params;

      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Call service with all business logic
      const updated = await ShoutoutService.acceptApplication(
        creatorId,
        applicationId
      );

      return res
        .status(200)
        .json(
          new ApiResponse(200, updated, "Application accepted successfully"),
        );
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: reject application
  static async rejectApplication(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const creatorId = (req as any).user?._id;
      const { applicationId } = req.params;

      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Call service with all business logic
      const updated = await ShoutoutService.rejectApplication(
        creatorId,
        applicationId
      );

      return res
        .status(200)
        .json(
          new ApiResponse(200, updated, "Application rejected successfully"),
        );
    } catch (error) {
      next(error);
    }
  }

  // APPLICANT: submit video for accepted application
  static async submitApplicationVideo(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const applicantId = (req as any).user?._id;
      const { applicationId } = req.params;
      
      // Handle both direct URL and uploaded file array from S3 middleware
      let videoUrl = req.body?.videoUrl || req.body?.video || req.body?.link;
      
      // If videoUrl is an array (from S3 upload), extract the URL
      if (Array.isArray(videoUrl) && videoUrl.length > 0) {
        videoUrl = videoUrl[0].url;
      }

      if (!applicantId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      if (!videoUrl)
        return res.status(400).json(new ApiError(400, "videoUrl is required"));

      // Call service with all business logic
      const updated = await ShoutoutService.submitApplicationVideo(
        applicantId,
        applicationId,
        videoUrl
      );

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Video submitted successfully"));
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: approve application work
  static async approveApplicationWork(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const creatorId = (req as any).user?._id;
      const { applicationId } = req.params;

      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Call service with all business logic
      const updated = await ShoutoutService.approveApplicationWork(
        creatorId,
        applicationId
      );

      // Credit applicant's wallet (payment logic kept in controller)
      const application = await applicationService.getById(applicationId, false);
      const shoutout = await shoutoutService.getById(String(application.shoutoutId), false);
      const payout = RazorpayService.calculatePaymentBreakdown(
        shoutout.budget || 0,
      );
      await PaymentService.adjustBalance({
        userId: application.applicantId,
        type: "credit",
        amount: payout.sellerPayout,
        source: "shoutout",
        meta: {
          shoutoutId: shoutout._id,
          applicationId: application._id,
          platformFee: payout.platformFee,
        },
      });

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            updated,
            "Application approved and payment credited",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: request revision on application work
  static async requestApplicationRevision(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const creatorId = (req as any).user?._id;
      const { applicationId } = req.params;
      const { revisionNote } = req.body;

      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      if (!revisionNote)
        return res
          .status(400)
          .json(new ApiError(400, "revisionNote is required"));

      // Call service with all business logic
      const updated = await ShoutoutService.requestApplicationRevision(
        creatorId,
        applicationId,
        revisionNote
      );

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Revision requested successfully"));
    } catch (error) {
      next(error);
    }
  }

  // CREATOR: get my applications (applications received on my general shoutouts)
  static async getMyApplications(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const creatorId = (req as any).user?._id;
      if (!creatorId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Get all general shoutouts created by this creator using CommonService
      const result = (await shoutoutService.getAll({
        creatorId,
        shoutoutType: "general",
        pagination: "false",
      })) as any;
      const creatorShoutouts = Array.isArray(result)
        ? result
        : result?.result || [];

      const shoutoutIds = creatorShoutouts.map((s: any) => s._id);

      // Get all applications for these shoutouts using CommonService
      const applications = await applicationService.getAll({
        shoutoutId: { $in: shoutoutIds },
      });

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            applications,
            "My applications fetched successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // USER: get my applied applications
  static async getMyAppliedApplications(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const applicantId = (req as any).user?._id;
      if (!applicantId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      // Get all applications submitted by this user using CommonService
      const applications = await applicationService.getAll({
        applicantId,
      });

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            applications,
            "My applied applications fetched successfully",
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  // ADMIN
  static async adminList(req: Request, res: Response, next: NextFunction) {
    try {
      // Support status filter through query parameter: ?status=pending
      const queryParams = {
        ...req.query,
        ...(req.query.status && { status: req.query.status }),
      };
      const result = await shoutoutService.getAll(
        queryParams,
        getAdminAggregationStages(),
      );
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Shoutouts fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async adminListByStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { status } = req.params;
      const result = await shoutoutService.getAll(
        { ...req.query, status },
        getAdminAggregationStages(),
      );
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Shoutouts fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async adminGetByStatusAndId(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { status, id } = req.params;
      const result = await shoutoutService.getAll(
        { ...req.query, status, _id: id, pagination: "false" },
        getAdminAggregationStages(),
      );
      const doc = Array.isArray(result)
        ? result[0]
        : result?.result?.[0] || result?.data?.[0];
      if (!doc)
        return res.status(404).json(new ApiError(404, "Shoutout not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Shoutout fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async adminUpdateByStatusAndId(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { status, id } = req.params;
      const payload = { ...req.body };
      if (!payload.status) payload.status = status;

      // Use CommonService to update
      const updated = await shoutoutService.updateById(id, payload);
      if (!updated)
        return res.status(404).json(new ApiError(404, "Shoutout not found"));

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Shoutout updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async adminDeleteByStatusAndId(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { id } = req.params;

      // Use CommonService to delete
      const deleted = await shoutoutService.deleteById(id);
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Shoutout not found"));

      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Shoutout deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  // ADMIN: get shoutout by ID
  static async adminGetById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      // Use CommonService to get by ID
      const doc = await shoutoutService.getById(id, false);

      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Shoutout fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async adminUpdateById(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { id } = req.params;
      const payload = { ...req.body };

      // Use CommonService to update
      const updated = await shoutoutService.updateById(id, payload);

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Shoutout updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  // ADMIN: delete shoutout by ID
  static async adminDeleteById(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { id } = req.params;

      // Use CommonService to delete
      const deleted = await shoutoutService.deleteById(id);

      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Shoutout deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async adminCancel(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const current = await shoutoutService.getById(id, false);
      const isPaid = current.paymentStatus === "paid";

      // Use CommonService to get and update
      const updated = await shoutoutService.updateById(id, {
        status: "cancelled",
        paymentStatus: isPaid ? "refunded" : current.paymentStatus,
        paymentDetails: isPaid
          ? {
              ...(current as any).paymentDetails,
              status: "refunded",
              refundedAt: new Date(),
            }
          : (current as any).paymentDetails,
      });

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Shoutout cancelled"));
    } catch (error) {
      next(error);
    }
  }

  /**
   * Creator cancels a pending shoutout and requests refund
   * Status: pending → cancelled
   * Admin will then process refund and mark as "refunded"
   */
  static async cancelShoutout(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const creatorId = (req as any).user?._id;
      const { id: shoutoutId } = req.params;
      const { reason } = req.body;

      if (!creatorId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(shoutoutId, false);
      if (!shoutout) {
        return res.status(404).json(new ApiError(404, "Shoutout not found"));
      }

      // Verify user is creator
      if (String(shoutout.creatorId) !== String(creatorId)) {
        return res.status(403).json(new ApiError(403, "Only creator can cancel shoutout"));
      }

      // Only allow cancellation if shoutout is in pending status
      if (shoutout.status !== "pending") {
        return res.status(400).json(
          new ApiError(400, `Shoutout cannot be cancelled. Current status: ${shoutout.status}. Only pending shoutouts can be cancelled.`)
        );
      }

      // Update shoutout status to cancelled
      const updatedShoutout = await shoutoutService.updateById(shoutoutId, {
        status: "cancelled",
        cancellation: {
          cancelledAt: new Date(),
          cancellationReason: reason || "Creator requested cancellation",
          cancelledBy: creatorId,
        },
      });

      return res.status(200).json(
        new ApiResponse(200, updatedShoutout, "Shoutout cancelled successfully. Refund will be processed by admin.")
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Admin refunds platform fee for a cancelled shoutout
   * Changes status from "cancelled" to "refunded"
   * Refunds payment amount to creator's wallet/account
   */
  static async adminRefund(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id: shoutoutId } = req.params;
      const { notes } = req.body;

      // Get shoutout
      const shoutout = await shoutoutService.getById(shoutoutId, false);
      if (!shoutout) {
        return res.status(404).json(new ApiError(404, "Shoutout not found"));
      }

      // Only allow refund if shoutout is cancelled
      if (shoutout.status !== "cancelled") {
        return res.status(400).json(
          new ApiError(400, `Shoutout cannot be refunded. Current status: ${shoutout.status}. Only cancelled shoutouts can be refunded.`)
        );
      }

      // Check if refund was already processed
      if (shoutout.status === "refunded") {
        return res.status(400).json(
          new ApiError(400, "Shoutout has already been refunded")
        );
      }

      // Get payment details
      const paymentDetails = (shoutout as any).paymentDetails;
      const amountToPay = paymentDetails?.amountPaid || paymentDetails?.platformFee || 0;

      if (amountToPay <= 0) {
        // No payment to refund, just mark as refunded
        const updated = await shoutoutService.updateById(shoutoutId, {
          status: "refunded",
          paymentStatus: "refunded",
          refund: {
            refundedAt: new Date(),
            refundedBy: (req as any).user?._id,
            notes: notes || "No payment to refund",
            amount: 0,
          },
        });

        return res.status(200).json(
          new ApiResponse(200, updated, "Shoutout marked as refunded (no payment to process)")
        );
      }

      // TODO: Integrate with payment service to refund to creator's Razorpay account or wallet
      // For now, just update status and log the refund
      const updated = await shoutoutService.updateById(shoutoutId, {
        status: "refunded",
        paymentStatus: "refunded",
        paymentDetails: {
          ...paymentDetails,
          status: "refunded",
          refundedAt: new Date(),
        },
        refund: {
          refundedAt: new Date(),
          refundedBy: (req as any).user?._id,
          amount: amountToPay,
          notes: notes || `Refund processed for amount: ₹${amountToPay}`,
          razorpayOrderId: paymentDetails?.razorpayOrderId,
        },
      });

      return res.status(200).json(
        new ApiResponse(
          200,
          updated,
          `Shoutout refunded successfully. Amount: ₹${amountToPay}`
        )
      );
    } catch (err) {
      next(err);
    }
  }
}
