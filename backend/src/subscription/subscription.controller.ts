import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import ApiResponse from "../utils/ApiResponse";
import ApiError from "../utils/ApiError";
import {
  UserSubscription,
  IUserSubscription,
  SubscriptionStatus,
} from "../modals/userSubscription.model";
import { SubscriptionPlan } from "../modals/subscriptionPlan.model";
import { CommonService } from "../services/common.services";
import { User } from "../modals/user.model";
import { RazorpayService } from "../config/razorpay";
import { AppleIapService } from "../services/appleIap.service";

const subscriptionService = new CommonService(UserSubscription);

export class UserSubscriptionController {
  /**
   * Get available subscription plans for users to browse
   * GET /subscription/plans
   */
  static async getAvailablePlans(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await SubscriptionPlan.find({
        status: "active",
        isVisible: true,
      }).select("-createdBy -updatedBy").sort({ tier: 1, price: 1 });

      return res.status(200).json(new ApiResponse(200, plans, "Available plans fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get a single plan details
   * GET /subscription/plans/:id
   */
  static async getPlanDetails(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const plan = await SubscriptionPlan.findById(id)
        .select("-createdBy -updatedBy");

      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      return res.status(200).json(new ApiResponse(200, plan, "Plan details fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get current user's active subscription(s)
   * GET /subscription/my-subscription
   */
  static async getCurrentSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        throw new ApiError(401, "User not authenticated");
      }

      // Get the most recent active subscription
      const subscription = await UserSubscription.findOne({
        userId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      })
        .populate("planId", "-createdBy -updatedBy")
        .populate("userId", "email name role")
        .sort({ endDate: -1 });

      if (!subscription) {
        return res.status(200).json(new ApiResponse(200, null, "No active subscription found"));
      }

      return res.status(200).json(new ApiResponse(200, subscription, "Active subscription fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get all user's subscriptions (history)
   * GET /subscription/my-subscriptions
   */
  static async getUserSubscriptions(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        throw new ApiError(401, "User not authenticated");
      }

      const subscriptions = await UserSubscription.find({ userId })
        .populate("planId", "-createdBy -updatedBy")
        .sort({ createdAt: -1 });

      // Add computed isActive status to each subscription
      const subscriptionsWithStatus = subscriptions.map((sub) => ({
        ...sub.toObject(),
        isActiveComputed: sub.status === SubscriptionStatus.ACTIVE && sub.endDate > new Date(),
      }));

      return res.status(200).json(new ApiResponse(200, subscriptionsWithStatus, "User subscriptions fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Check if user can apply to campaigns (has active subscription)
   * GET /subscription/can-apply
   */
  static async canApplyToCampaigns(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        throw new ApiError(401, "User not authenticated");
      }

      const activeSubscription = await UserSubscription.findOne({
        userId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      }).populate("planId", "canApplyToCampaigns");

      const canApply = activeSubscription?.planId?.canApplyToCampaigns ?? false;

      return res.status(200).json(new ApiResponse(200, { canApply, subscription: activeSubscription }, "Campaign eligibility checked"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get user's subscription usage stats
   * GET /subscription/usage-stats
   */
  static async getUsageStats(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        throw new ApiError(401, "User not authenticated");
      }

      const activeSubscription = await UserSubscription.findOne({
        userId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      }).populate("planId");

      if (!activeSubscription) {
        return res.status(200).json(new ApiResponse(200, null, "No active subscription found"));
      }

      const plan = activeSubscription.planId as any;

      const stats = {
        subscription: {
          planName: plan.name,
          tier: plan.tier,
          expiresAt: activeSubscription.endDate,
          daysRemaining: Math.ceil((activeSubscription.endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
        },
        usage: {
          applicationsThisMonth: activeSubscription.applicationsThisMonth,
          maxApplicationsPerMonth: plan.maxCampaignsPerMonth || "Unlimited",
          activeApplications: activeSubscription.activeApplications,
          maxActiveApplications: plan.maxActiveApplications || "Unlimited",
        },
        limits: {
          canApplyToCampaigns: plan.canApplyToCampaigns,
          canEditProfile: plan.canEditProfile,
          canSetCustomRates: plan.canSetCustomRates,
          canAccessAnalytics: plan.canAccessAnalytics,
          premiumSupport: plan.premiumSupport,
        },
      };

      return res.status(200).json(new ApiResponse(200, stats, "Usage statistics fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Request to upgrade/change subscription plan (user initiates payment)
   * POST /subscription/upgrade
   */
  static async requestUpgrade(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      const { planId } = req.body;

      if (!userId) {
        throw new ApiError(401, "User not authenticated");
      }

      if (!planId) {
        throw new ApiError(400, "Plan ID is required");
      }

      const plan = await SubscriptionPlan.findById(planId);
      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      // Check if user already has an active subscription for this plan
      const existingSubscription = await UserSubscription.findOne({
        userId,
        planId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      });

      if (existingSubscription) {
        throw new ApiError(400, "You already have an active subscription for this plan");
      }

      // Return upgrade details that can be used to initiate payment
      const upgradeDetails = {
        planId,
        planName: plan.name,
        planTier: plan.tier,
        price: plan.price,
        currency: plan.currency,
        durationDays: plan.durationDays,
        features: plan.features,
        userId,
        message: "Proceed to payment to complete your subscription",
      };

      return res.status(200).json(new ApiResponse(200, upgradeDetails, "Upgrade details fetched. Proceed to payment."));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Initiate subscription payment (create Razorpay order)
   * POST /subscription/initiate-payment
   */
  static async initiatePayment(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      const { planId } = req.body;

      if (!userId) {
        throw new ApiError(401, "User not authenticated");
      }

      if (!planId) {
        throw new ApiError(400, "Plan ID is required");
      }

      const plan = await SubscriptionPlan.findById(planId);
      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      if (plan.status !== "active") {
        throw new ApiError(400, "This subscription plan is not available");
      }

      // Check if user already has an active subscription for this plan
      const existingSubscription = await UserSubscription.findOne({
        userId,
        planId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      });

      if (existingSubscription) {
        throw new ApiError(400, "You already have an active subscription for this plan");
      }

      // Get user details
      const user = await User.findById(userId);
      if (!user) {
        throw new ApiError(404, "User not found");
      }

      // Create unique transaction ID
      const transactionId = `sub_${userId}_${planId}_${Date.now()}`;

      // Create Razorpay order
      const orderResult = await RazorpayService.createOrder(
        plan.price,
        transactionId,
        {
          userId: userId.toString(),
          userName: `${user.firstName} ${user.lastName}` || user.email,
          planName: plan.name,
          planTier: plan.tier,
        }
      );

      if (!orderResult.success || !orderResult.data) {
        throw new ApiError(500, orderResult.message || "Failed to create payment order");
      }

      // Return payment details
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            orderId: orderResult.data.orderId,
            keyId: orderResult.data.keyId,
            amount: orderResult.data.amount,
            currency: orderResult.data.currency,
            planId,
            planName: plan.name,
            planTier: plan.tier,
            transactionId, // Frontend should store this for verification
          },
          "Payment order created successfully. Proceed to checkout."
        )
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Verify subscription payment (verify Razorpay signature and create subscription)
   * POST /subscription/verify-and-create
   * This is the CORRECT flow: verify payment first, then create subscription
   */
  static async verifyAndCreateSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const authenticatedUserId = (req as any).user?._id;
      const {
        planId,
        orderId,
        paymentId,
        signature,
        transactionId,
      } = req.body;

      if (!authenticatedUserId) {
        throw new ApiError(401, "User not authenticated");
      }

      if (!orderId || !paymentId || !signature || !planId) {
        throw new ApiError(400, "orderId, paymentId, signature, and planId are required");
      }

      // ==================== VERIFY PAYMENT SIGNATURE ====================
      // This proves the payment really came from Razorpay
      const isSignatureValid = RazorpayService.verifyPaymentSignature(
        orderId,
        paymentId,
        signature
      );

      if (!isSignatureValid) {
        throw new ApiError(400, "Payment signature verification failed. Payment is not legitimate.");
      }

      // ==================== GET PLAN DETAILS ====================
      const plan = await SubscriptionPlan.findById(planId);
      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      // ==================== GET USER ====================
      const user = await User.findById(authenticatedUserId);
      if (!user) {
        throw new ApiError(404, "User not found");
      }

      // ==================== CHECK FOR EXISTING ACTIVE SUBSCRIPTION ====================
      const existingActive = await UserSubscription.findOne({
        userId: authenticatedUserId,
        planId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      });

      if (existingActive) {
        throw new ApiError(400, "You already have an active subscription for this plan");
      }

      // ==================== CREATE SUBSCRIPTION ====================
      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);

      const newSubscription = new UserSubscription({
        userId: authenticatedUserId,
        planId,
        startDate,
        endDate,
        status: SubscriptionStatus.ACTIVE,
        isActive: true,
        paymentMethod: "razorpay",
        paymentId,
        orderId,
        transactionId,
        amountPaid: plan.price,
        currency: plan.currency,
        autoRenew: false,
        source: "direct_purchase",
      });

      await newSubscription.save();

      const populatedSubscription = await UserSubscription.findById(newSubscription._id)
        .populate("planId", "-createdBy -updatedBy")
        .populate("userId", "email firstName lastName");

      return res.status(201).json(
        new ApiResponse(
          201,
          populatedSubscription,
          "✅ Payment verified and subscription created successfully! You can now apply to campaigns."
        )
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Create user subscription (called after successful payment)
   * This would typically be called by admin or payment service
   * POST /subscription/create
   */
  static async createSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const authenticatedUserId = (req as any).user?._id;
      let {
        userId,
        planId,
        paymentId,
        orderId,
        transactionId,
        amountPaid,
        autoRenew = false,
        source = "direct_purchase",
      } = req.body;

      // Use authenticated user ID if not provided in body (for security)
      if (!userId) {
        userId = authenticatedUserId;
      }

      // Verify user is creating subscription for themselves (unless admin)
      if (userId.toString() !== authenticatedUserId.toString()) {
        // In future, add admin check here
        throw new ApiError(403, "You can only create subscriptions for yourself");
      }

      if (!userId || !planId) {
        throw new ApiError(400, "User ID and Plan ID are required");
      }

      const plan = await SubscriptionPlan.findById(planId);
      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      const user = await User.findById(userId);
      if (!user) {
        throw new ApiError(404, "User not found");
      }

      // Check if user already has active subscription for this plan
      const existingActive = await UserSubscription.findOne({
        userId,
        planId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      });

      if (existingActive) {
        throw new ApiError(400, "You already have an active subscription for this plan");
      }

      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);

      const newSubscription = new UserSubscription({
        userId,
        planId,
        startDate,
        endDate,
        status: SubscriptionStatus.ACTIVE,
        isActive: true,
        paymentMethod: "payment_gateway",
        paymentId,
        orderId,
        transactionId,
        amountPaid: amountPaid || plan.price,
        currency: plan.currency,
        autoRenew,
        source,
      });

      await newSubscription.save();

      const populatedSubscription = await UserSubscription.findById(newSubscription._id)
        .populate("planId", "-createdBy -updatedBy")
        .populate("userId", "email name");

      return res.status(201).json(
        new ApiResponse(
          201,
          populatedSubscription,
          "Subscription created successfully. You can now apply to campaigns as per your plan limit!"
        )
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Cancel user's active subscription
   * POST /subscription/cancel
   */
  static async cancelSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      const { cancellationReason } = req.body;

      if (!userId) {
        throw new ApiError(401, "User not authenticated");
      }

      const subscription = await UserSubscription.findOne({
        userId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      });

      if (!subscription) {
        throw new ApiError(404, "No active subscription found to cancel");
      }

      subscription.status = SubscriptionStatus.CANCELLED;
      subscription.isActive = false;
      subscription.cancelledAt = new Date();
      subscription.cancelledBy = userId;
      subscription.cancellationReason = cancellationReason;
      subscription.autoRenew = false;

      await subscription.save();

      return res.status(200).json(new ApiResponse(200, subscription, "Subscription cancelled successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get plans comparison (for user decision making)
   * GET /subscription/plans/compare
   */
  static async comparePlans(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await SubscriptionPlan.find({
        status: "active",
        isVisible: true,
      })
        .select("name tier price durationDays features canApplyToCampaigns canSetCustomRates premiumSupport maxCampaignsPerMonth")
        .sort({ price: 1 });

      const comparison = {
        plans,
        features: [
          "canApplyToCampaigns",
          "canEditProfile",
          "canSetCustomRates",
          "canAccessAnalytics",
          "premiumSupport",
          "maxCampaignsPerMonth",
        ],
      };

      return res.status(200).json(new ApiResponse(200, comparison, "Plans comparison fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Verify Apple In-App Purchase receipt and activate/update subscription
   * POST /subscription/verify-apple
   */
  static async verifyAppleSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const authenticatedUserId = (req as any).user?._id || (req as any).user?.id;
      const {
        planId,
        productId,
        transactionId,
        receiptData,
        source = "ios_app",
      } = req.body;

      if (!authenticatedUserId) {
        throw new ApiError(401, "User not authenticated");
      }

      if (!receiptData) {
        throw new ApiError(400, "Receipt data is required");
      }

      // 1. Verify receipt with Apple (handles StoreKit 2 JWS cryptographic verification + StoreKit 1 fallback)
      const appleResult = await AppleIapService.verifyReceipt(receiptData, productId);

      // 2. Identify transaction details
      const targetProductId = productId || appleResult.productId;
      const finalTransactionId = transactionId || appleResult.transactionId || `apple_${Date.now()}`;
      const originalTransactionId = appleResult.originalTransactionId || finalTransactionId;

      // 3. Find plan in DB
      let plan: any = null;
      if (planId && mongoose.Types.ObjectId.isValid(planId)) {
        plan = await SubscriptionPlan.findById(planId);
      }

      if (!plan && targetProductId) {
        plan = await SubscriptionPlan.findOne({
          $or: [
            { appleProductId: targetProductId },
            { name: new RegExp(targetProductId.replace(/[^a-zA-Z0-9]/g, ".*"), "i") },
          ],
          status: "active",
        });
      }

      if (!plan) {
        plan = await SubscriptionPlan.findOne({
          $or: [
            { tier: "creator" as any },
            { tier: "basic" as any },
            { isDefault: true },
            { status: "active" },
          ],
          status: "active",
        });
      }

      // 4. Calculate subscription expiry date
      let expiresDate = appleResult.expiresDate;
      if (!expiresDate || isNaN(expiresDate.getTime())) {
        const durationDays = plan?.durationDays || 30;
        expiresDate = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);
      }

      const startDate = appleResult.purchaseDate && !isNaN(appleResult.purchaseDate.getTime())
        ? appleResult.purchaseDate
        : new Date();

      const amountPaid = plan ? plan.price : 499;

      // 5. Update or Create UserSubscription in MongoDB
      let userSub = await UserSubscription.findOne({
        userId: authenticatedUserId,
        status: SubscriptionStatus.ACTIVE,
      });

      if (userSub) {
        userSub.planId = plan ? plan._id : (planId || userSub.planId);
        userSub.startDate = startDate;
        userSub.endDate = expiresDate;
        userSub.status = SubscriptionStatus.ACTIVE;
        userSub.isActive = true;
        userSub.paymentMethod = "apple_iap";
        userSub.paymentGateway = "apple_iap";
        userSub.transactionId = finalTransactionId;
        userSub.appleOriginalTransactionId = originalTransactionId;
        userSub.appleProductId = targetProductId;
        userSub.amountPaid = amountPaid;
        userSub.source = source || "ios_app";
        userSub.updatedAt = new Date();
        await userSub.save();
      } else {
        userSub = await UserSubscription.create({
          userId: authenticatedUserId,
          planId: plan ? plan._id : planId,
          startDate,
          endDate: expiresDate,
          status: SubscriptionStatus.ACTIVE,
          isActive: true,
          paymentMethod: "apple_iap",
          paymentGateway: "apple_iap",
          transactionId: finalTransactionId,
          appleOriginalTransactionId: originalTransactionId,
          appleProductId: targetProductId,
          amountPaid,
          currency: plan ? plan.currency : "INR",
          source: source || "ios_app",
          autoRenew: true,
        });
      }

      // Populate plan information for full response
      await userSub.populate("planId", "-createdBy -updatedBy");

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            subscriptionId: userSub._id.toString(),
            status: userSub.status,
            planId: (plan ? plan._id : userSub.planId)?.toString(),
            startDate: userSub.startDate,
            endDate: userSub.endDate,
            subscription: userSub,
          },
          "Subscription activated successfully!"
        )
      );
    } catch (err) {
      next(err);
    }
  }
}
