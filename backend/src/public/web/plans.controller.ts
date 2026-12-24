import { Request, Response, NextFunction } from "express";
import { PlanStatus, SubscriptionPlan } from "../../modals/subscriptionPlan.model";

/**
 * GET /api/web/plans
 * A plan is listed when it is active, visible to users and switched on for the website.
 * Display fields only: no admin IDs, store product IDs or permission flags.
 */
export const getWebPlans = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const plans = await SubscriptionPlan.find({
      status: PlanStatus.ACTIVE,
      isVisible: true,
      showOnWebsite: { $ne: false },
    }).select("name description tier price currency billingCycle durationDays features").sort({ price: 1, _id: 1 }).lean();

    const data = plans.map((plan: any) => ({
      id: String(plan._id),
      name: plan.name,
      description: plan.description,
      tier: plan.tier,
      price: plan.price,
      currency: plan.currency,
      billingCycle: plan.billingCycle,
      durationDays: plan.durationDays,
      features: (plan.features ?? []).filter((f: any) => f.enabled !== false).map((f: any) => f.name),
    }));
    res.set("Cache-Control", "public, max-age=60");
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
