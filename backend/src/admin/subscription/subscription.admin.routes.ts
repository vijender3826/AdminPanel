import { Router } from "express";
import { SubscriptionAdminController } from "./subscription.admin.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";

const router = Router();

/**
 * All routes protected with authentication and admin authorization
 */

/**
 * GET /admin/subscription/plans
 * Get all subscription plans with pagination and filtering
 */
router.get(
  "/plans",
  authenticateToken,
  authorize(AdminRole.ADMIN),
  SubscriptionAdminController.listPlans
);

/**
 * GET /admin/subscription/plans/grouped/by-tier
 * Get plans grouped by tier (use before /:id route)
 */
router.get(
  "/plans/grouped/by-tier",
  authenticateToken,
  authorize(AdminRole.ADMIN),
  SubscriptionAdminController.getPlansByTier
);

/**
 * GET /admin/subscription/plans/stats
 * Get statistics about subscription plans (use before /:id route)
 */
router.get(
  "/plans/stats",
  authenticateToken,
  authorize(AdminRole.ADMIN),
  SubscriptionAdminController.getPlanStats
);

/**
 * GET /admin/subscription/plans/:id
 * Get a single subscription plan by ID
 */
router.get(
  "/plans/:id",
  authenticateToken,
  authorize(AdminRole.ADMIN),
  SubscriptionAdminController.getPlanById
);

/**
 * POST /admin/subscription/plans
 * Create a new subscription plan
 * Body: {
 *   name: string,
 *   description?: string,
 *   tier: "basic" | "standard" | "premium" | "enterprise",
 *   price: number,
 *   currency?: string,
 *   billingCycle: "monthly" | "quarterly" | "yearly",
 *   durationDays: number,
 *   features?: IFeature[],
 *   maxCampaignsPerMonth?: number,
 *   canApplyToCampaigns?: boolean,
 *   canSetCustomRates?: boolean,
 *   premiumSupport?: boolean,
 *   isVisible?: boolean
 * }
 */
router.post(
  "/plans",
  authenticateToken,
  authorize(AdminRole.ADMIN),
  SubscriptionAdminController.createPlan
);

/**
 * PUT /admin/subscription/plans/:id
 * Update a subscription plan
 */
router.put(
  "/plans/:id",
  authenticateToken,
  authorize(AdminRole.ADMIN),
  SubscriptionAdminController.updatePlan
);

/**
 * PATCH /admin/subscription/plans/:id/status
 * Update plan status (active, inactive, archived)
 * Body: { status: "active" | "inactive" | "archived" }
 */
router.patch(
  "/plans/:id/status",
  authenticateToken,
  authorize(AdminRole.ADMIN),
  SubscriptionAdminController.updatePlanStatus
);

/**
 * DELETE /admin/subscription/plans/:id
 * Delete a subscription plan
 */
router.delete(
  "/plans/:id",
  authenticateToken,
  authorize(AdminRole.ADMIN),
  SubscriptionAdminController.deletePlan
);

export default router;
