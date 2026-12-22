import { Request, Response, NextFunction } from "express";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import {
  SubscriptionPlan,
  ISubscriptionPlan,
  PlanStatus,
  PlanTier,
  LimitType,
} from "../../modals/subscriptionPlan.model";
import { CommonService } from "../../services/common.services";

const planService = new CommonService(SubscriptionPlan);

export class SubscriptionAdminController {
  /**
   * Get all subscription plans with pagination and filtering
   * GET /admin/subscription/plans
   */
  static async listPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await planService.getAll(req.query, [
        {
          $lookup: {
            from: "users",
            localField: "createdBy",
            foreignField: "_id",
            as: "createdByData",
          },
        },
        { $unwind: { path: "$createdByData", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            name: 1,
            description: 1,
            tier: 1,
            price: 1,
            currency: 1,
            durationDays: 1,
            billingCycle: 1,
            status: 1,
            isVisible: 1,
            showOnWebsite: { $ifNull: ["$showOnWebsite", true] },
            isDefault: 1,
            limitType: 1,
            applicationLimit: 1,
            canApplyToCampaigns: 1,
            canSetCustomRates: 1,
            premiumSupport: 1,
            featuresCount: { $size: "$features" },
            createdAt: 1,
            updatedAt: 1,
            createdByEmail: "$createdByData.email",
          },
        },
      ]);

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Subscription plans fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get a single subscription plan by ID
   * GET /admin/subscription/plans/:id
   */
  static async getPlanById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const plan = await SubscriptionPlan.findById(id)
        .populate("createdBy", "email name")
        .populate("updatedBy", "email name");

      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      return res
        .status(200)
        .json(new ApiResponse(200, plan, "Subscription plan fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Create a new subscription plan
   * POST /admin/subscription/plans
   * Required: name, limitType, tier, price, billingCycle, durationDays, status
   * Conditional: applicationLimit (required if limitType is 'manual')
   */
  static async createPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        name,
        description,
        tier,
        price,
        currency = "INR",
        billingCycle,
        durationDays,
        features,
        limitType = LimitType.UNLIMITED,
        applicationLimit,
        canApplyToCampaigns,
        canEditProfile,
        canSetCustomRates,
        canAccessAnalytics,
        premiumSupport,
        status = PlanStatus.ACTIVE,
        isVisible = true,
        showOnWebsite = true,
        isDefault = false,
      } = req.body;

      // Validation - Required Fields
      if (!name || !tier || price === undefined || !billingCycle || !durationDays) {
        throw new ApiError(400, "Missing required fields: name, tier, price, billingCycle, durationDays");
      }

      if (!Object.values(PlanTier).includes(tier)) {
        throw new ApiError(400, `Invalid tier. Must be one of: ${Object.values(PlanTier).join(", ")}`);
      }

      if (price < 0) {
        throw new ApiError(400, "Price must be a positive number");
      }

      if (durationDays < 1) {
        throw new ApiError(400, "Duration must be at least 1 day");
      }

      // Validate limitType (new required field)
      if (!Object.values(LimitType).includes(limitType)) {
        throw new ApiError(400, `Invalid limitType. Must be one of: ${Object.values(LimitType).join(", ")}`);
      }

      // Validate applicationLimit if manual
      if (limitType === LimitType.MANUAL && !applicationLimit) {
        throw new ApiError(400, "applicationLimit is required when limitType is 'manual'");
      }

      if (limitType === LimitType.MANUAL && applicationLimit < 1) {
        throw new ApiError(400, "applicationLimit must be at least 1");
      }

      // If setting as default, unset other defaults
      if (isDefault) {
        await SubscriptionPlan.updateMany({ isDefault: true }, { isDefault: false });
      }

      const newPlan = new SubscriptionPlan({
        name,
        description,
        tier,
        price,
        currency,
        billingCycle,
        durationDays,
        features: features || [],
        limitType,
        applicationLimit: limitType === LimitType.MANUAL ? applicationLimit : undefined,
        canApplyToCampaigns: canApplyToCampaigns ?? true,
        canEditProfile: canEditProfile ?? true,
        canSetCustomRates: canSetCustomRates ?? false,
        canAccessAnalytics: canAccessAnalytics ?? false,
        premiumSupport: premiumSupport ?? false,
        status,
        isVisible,
        showOnWebsite,
        isDefault,
        createdBy: (req as any).user?._id,
      });

      await newPlan.save();

      return res.status(201).json(new ApiResponse(201, newPlan, "Subscription plan created successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update a subscription plan
   * PUT /admin/subscription/plans/:id
   */
  static async updatePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const updates = req.body;

      const plan = await SubscriptionPlan.findById(id);
      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      // Validate tier if being updated
      if (updates.tier && !Object.values(PlanTier).includes(updates.tier)) {
        throw new ApiError(400, `Invalid tier. Must be one of: ${Object.values(PlanTier).join(", ")}`);
      }

      // Validate limitType if being updated
      if (updates.limitType && !Object.values(LimitType).includes(updates.limitType)) {
        throw new ApiError(400, `Invalid limitType. Must be one of: ${Object.values(LimitType).join(", ")}`);
      }

      // Validate applicationLimit if manual
      if (updates.limitType === LimitType.MANUAL && !updates.applicationLimit) {
        throw new ApiError(400, "applicationLimit is required when limitType is 'manual'");
      }

      if (updates.applicationLimit !== undefined && updates.applicationLimit < 1) {
        throw new ApiError(400, "applicationLimit must be at least 1");
      }

      // Validate price
      if (updates.price !== undefined && updates.price < 0) {
        throw new ApiError(400, "Price must be a positive number");
      }

      // Validate duration
      if (updates.durationDays !== undefined && updates.durationDays < 1) {
        throw new ApiError(400, "Duration must be at least 1 day");
      }

      // If setting as default, unset other defaults
      if (updates.isDefault === true && !plan.isDefault) {
        await SubscriptionPlan.updateMany({ isDefault: true }, { isDefault: false });
      }

      // Update the plan
      Object.assign(plan, updates);
      plan.updatedBy = (req as any).user?._id;

      await plan.save();

      return res.status(200).json(new ApiResponse(200, plan, "Subscription plan updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Delete a subscription plan
   * DELETE /admin/subscription/plans/:id
   */
  static async deletePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const plan = await SubscriptionPlan.findByIdAndDelete(id);
      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      return res.status(200).json(new ApiResponse(200, plan, "Subscription plan deleted successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update plan status (active, inactive, archived)
   * PATCH /admin/subscription/plans/:id/status
   */
  static async updatePlanStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status || !Object.values(PlanStatus).includes(status)) {
        throw new ApiError(400, `Invalid status. Must be one of: ${Object.values(PlanStatus).join(", ")}`);
      }

      const plan = await SubscriptionPlan.findByIdAndUpdate(
        id,
        { status, updatedBy: (req as any).user?._id },
        { new: true }
      );

      if (!plan) {
        throw new ApiError(404, "Subscription plan not found");
      }

      return res.status(200).json(new ApiResponse(200, plan, "Plan status updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get plans grouped by tier for dashboard display
   * GET /admin/subscription/plans/grouped/by-tier
   */
  static async getPlansByTier(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await SubscriptionPlan.aggregate([
        { $match: { status: PlanStatus.ACTIVE } },
        {
          $group: {
            _id: "$tier",
            plans: { $push: "$$ROOT" },
            count: { $sum: 1 },
            avgPrice: { $avg: "$price" },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      return res.status(200).json(new ApiResponse(200, plans, "Plans fetched by tier successfully"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get statistics about subscription plans
   * GET /admin/subscription/plans/stats
   */
  static async getPlanStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await SubscriptionPlan.aggregate([
        {
          $group: {
            _id: null,
            totalPlans: { $sum: 1 },
            activePlans: {
              $sum: { $cond: [{ $eq: ["$status", PlanStatus.ACTIVE] }, 1, 0] },
            },
            inactivePlans: {
              $sum: { $cond: [{ $eq: ["$status", PlanStatus.INACTIVE] }, 1, 0] },
            },
            avgPrice: { $avg: "$price" },
            minPrice: { $min: "$price" },
            maxPrice: { $max: "$price" },
            totalFeatures: { $sum: { $size: "$features" } },
            unlimitedPlans: {
              $sum: { $cond: [{ $eq: ["$limitType", LimitType.UNLIMITED] }, 1, 0] },
            },
            manualLimitPlans: {
              $sum: { $cond: [{ $eq: ["$limitType", LimitType.MANUAL] }, 1, 0] },
            },
          },
        },
      ]);

      return res.status(200).json(new ApiResponse(200, stats[0] || {}, "Plan statistics fetched successfully"));
    } catch (err) {
      next(err);
    }
  }
}
