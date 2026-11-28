import { Router } from "express";
import { UserSubscriptionController } from "./subscription.controller";
import { authenticateToken } from "../middlewares/authMiddleware";

const router = Router();

/**
 * Public routes (no authentication required)
 */

/**
 * GET /subscription/plans
 * Get all available subscription plans
 */
router.get("/plans", UserSubscriptionController.getAvailablePlans);

/**
 * GET /subscription/plans/:id
 * Get single plan details
 */
router.get("/plans/:id", UserSubscriptionController.getPlanDetails);

/**
 * GET /subscription/plans/compare
 * Get plans comparison for decision making
 */
router.get("/plans/compare", UserSubscriptionController.comparePlans);

/**
 * Protected routes (requires authentication)
 */

/**
 * GET /subscription/my-subscription
 * Get user's current active subscription
 */
router.get(
  "/my-subscription",
  authenticateToken,
  UserSubscriptionController.getCurrentSubscription
);

/**
 * GET /subscription/my-subscriptions
 * Get all user's subscriptions (history)
 */
router.get(
  "/my-subscriptions",
  authenticateToken,
  UserSubscriptionController.getUserSubscriptions
);

/**
 * GET /subscription/can-apply
 * Check if user can apply to campaigns (has active subscription)
 */
router.get(
  "/can-apply",
  authenticateToken,
  UserSubscriptionController.canApplyToCampaigns
);

/**
 * GET /subscription/usage-stats
 * Get user's subscription usage statistics
 */
router.get(
  "/usage-stats",
  authenticateToken,
  UserSubscriptionController.getUsageStats
);

/**
 * POST /subscription/upgrade
 * Request to upgrade/change subscription plan
 * Body: { planId: string }
 */
router.post(
  "/upgrade",
  authenticateToken,
  UserSubscriptionController.requestUpgrade
);

/**
 * POST /subscription/initiate-payment
 * Create Razorpay order for subscription payment
 * Body: { planId: string }
 * Returns: { orderId, keyId, amount, currency, planId, transactionId }
 */
router.post(
  "/initiate-payment",
  authenticateToken,
  UserSubscriptionController.initiatePayment
);

/**
 * POST /subscription/verify-and-create
 * CORRECT FLOW: Verify payment signature + create subscription
 * Body: {
 *   planId: string,
 *   orderId: string,      (from Razorpay)
 *   paymentId: string,    (from Razorpay)
 *   signature: string,    (from Razorpay - proves payment is real)
 *   transactionId: string (from initiate-payment response)
 * }
 * Returns: Created subscription with plan details
 */
router.post(
  "/verify-and-create",
  authenticateToken,
  UserSubscriptionController.verifyAndCreateSubscription
);

/**
 * POST /subscription/create
 * Create user subscription (called after payment)
 * Body: {
 *   userId: string,
 *   planId: string,
 *   paymentId?: string,
 *   transactionId?: string,
 *   amountPaid: number,
 *   autoRenew?: boolean,
 *   source?: string
 * }
 */
router.post(
  "/create",
  authenticateToken,
  UserSubscriptionController.createSubscription
);

/**
 * POST /subscription/cancel
 * Cancel user's active subscription
 * Body: { cancellationReason?: string }
 */
router.post(
  "/cancel",
  authenticateToken,
  UserSubscriptionController.cancelSubscription
);

/**
 * POST /subscription/verify-apple
 * Verify Apple In-App Purchase receipt and activate/update subscription
 * Headers: Authorization: Bearer <user_jwt_token>
 * Body: {
 *   planId?: string,
 *   productId?: string,
 *   transactionId?: string,
 *   receiptData: string,
 *   source?: string
 * }
 */
router.post(
  "/verify-apple",
  authenticateToken,
  UserSubscriptionController.verifyAppleSubscription
);

export default router;
