import { UserSubscription, SubscriptionStatus } from "../modals/userSubscription.model";
import { SubscriptionPlan } from "../modals/subscriptionPlan.model";
import ApiError from "../utils/ApiError";

/**
 * Subscription Service
 * Handles all subscription-related business logic including
 * validation for campaign applications
 */
export class SubscriptionService {
  /**
   * Check if a user has an active subscription
   * @param userId - The user's ID
   * @returns UserSubscription or null
   */
  static async getActiveSubscription(userId: string) {
    try {
      const subscription = await UserSubscription.findOne({
        userId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      }).populate("planId");

      return subscription;
    } catch (error) {
      throw new ApiError(500, "Error fetching user subscription");
    }
  }

  /**
   * Check if user can apply to campaigns
   * @param userId - The user's ID
   * @throws ApiError if user cannot apply
   * @returns The active subscription or throw error
   */
  static async validateCampaignApplicationEligibility(userId: string) {
    try {
      const subscription = await this.getActiveSubscription(userId);

      if (!subscription) {
        throw new ApiError(
          403,
          "No active subscription found. Please subscribe to a plan to apply for campaigns."
        );
      }

      const plan = subscription.planId as any;

      if (!plan.canApplyToCampaigns) {
        throw new ApiError(
          403,
          `Your current plan (${plan.name}) does not allow campaign applications. Please upgrade your plan.`
        );
      }

      return subscription;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, "Error validating campaign eligibility");
    }
  }

  /**
   * Check if user can apply based on monthly limit
   * @param userId - The user's ID
   * @throws ApiError if limit exceeded
   */
  static async validateMonthlyApplicationLimit(userId: string) {
    try {
      const subscription = await this.getActiveSubscription(userId);

      if (!subscription) {
        throw new ApiError(403, "No active subscription found");
      }

      const plan = subscription.planId as any;

      if (!plan.maxCampaignsPerMonth) {
        // No limit if maxCampaignsPerMonth is not set
        return true;
      }

      const currentDate = new Date();
      const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);

      // Get applications count for this month from the UserSubscription record
      if (subscription.applicationsThisMonth >= plan.maxCampaignsPerMonth) {
        throw new ApiError(
          403,
          `Monthly application limit reached. You have applied to ${subscription.applicationsThisMonth}/${plan.maxCampaignsPerMonth} campaigns this month.`
        );
      }

      return true;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, "Error validating monthly limit");
    }
  }

  /**
   * Check if user can have more active applications
   * @param userId - The user's ID
   * @throws ApiError if limit exceeded
   */
  static async validateActiveApplicationLimit(userId: string) {
    try {
      const subscription = await this.getActiveSubscription(userId);

      if (!subscription) {
        throw new ApiError(403, "No active subscription found");
      }

      const plan = subscription.planId as any;

      if (!plan.maxActiveApplications) {
        // No limit if maxActiveApplications is not set
        return true;
      }

      if (subscription.activeApplications >= plan.maxActiveApplications) {
        throw new ApiError(
          403,
          `Active applications limit reached. You have ${subscription.activeApplications}/${plan.maxActiveApplications} active applications.`
        );
      }

      return true;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, "Error validating active applications limit");
    }
  }

  /**
   * Get subscription status summary for a user
   * @param userId - The user's ID
   */
  static async getSubscriptionStatusSummary(userId: string) {
    try {
      const subscription = await this.getActiveSubscription(userId);

      if (!subscription) {
        return {
          hasActiveSubscription: false,
          message: "No active subscription",
        };
      }

      const plan = subscription.planId as any;
      const now = new Date();
      const daysRemaining = Math.ceil(
        (subscription.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      return {
        hasActiveSubscription: true,
        planName: plan.name,
        planTier: plan.tier,
        expiresAt: subscription.endDate,
        daysRemaining,
        canApplyToCampaigns: plan.canApplyToCampaigns,
        monthlyApplicationsUsed: subscription.applicationsThisMonth,
        monthlyApplicationsLimit: plan.maxCampaignsPerMonth || "Unlimited",
        activeApplications: subscription.activeApplications,
        activeApplicationsLimit: plan.maxActiveApplications || "Unlimited",
      };
    } catch (error) {
      throw new ApiError(500, "Error getting subscription status");
    }
  }

  /**
   * Increment user's monthly application count
   * @param userId - The user's ID
   */
  static async incrementApplicationCount(userId: string) {
    try {
      const subscription = await UserSubscription.findOne({
        userId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      });

      if (!subscription) {
        throw new ApiError(403, "No active subscription found");
      }

      subscription.applicationsThisMonth += 1;
      subscription.lastApplicationDate = new Date();
      await subscription.save();

      return subscription;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, "Error incrementing application count");
    }
  }

  /**
   * Increment user's active applications count
   * @param userId - The user's ID
   */
  static async incrementActiveApplications(userId: string) {
    try {
      const subscription = await UserSubscription.findOne({
        userId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      });

      if (!subscription) {
        throw new ApiError(403, "No active subscription found");
      }

      subscription.activeApplications += 1;
      await subscription.save();

      return subscription;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, "Error incrementing active applications");
    }
  }

  /**
   * Decrement user's active applications count
   * @param userId - The user's ID
   */
  static async decrementActiveApplications(userId: string) {
    try {
      const subscription = await UserSubscription.findOne({
        userId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      });

      if (!subscription) {
        throw new ApiError(403, "No active subscription found");
      }

      if (subscription.activeApplications > 0) {
        subscription.activeApplications -= 1;
      }
      await subscription.save();

      return subscription;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, "Error decrementing active applications");
    }
  }

  /**
   * Reset monthly application count (call at start of each month)
   * @param userId - The user's ID
   */
  static async resetMonthlyApplicationCount(userId: string) {
    try {
      await UserSubscription.updateOne(
        {
          userId,
          status: SubscriptionStatus.ACTIVE,
          endDate: { $gt: new Date() },
        },
        { applicationsThisMonth: 0 }
      );
      return true;
    } catch (error) {
      throw new ApiError(500, "Error resetting monthly application count");
    }
  }

  /**
   * Get users by subscription plan
   * @param planId - The plan's ID
   */
  static async getUsersByPlan(planId: string) {
    try {
      const users = await UserSubscription.find({
        planId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gt: new Date() },
      })
        .populate("userId", "email name role")
        .select("userId startDate endDate");

      return users;
    } catch (error) {
      throw new ApiError(500, "Error fetching users by plan");
    }
  }

  /**
   * Get expiring subscriptions (in next N days)
   * @param daysThreshold - Number of days to look ahead (default: 7)
   */
  static async getExpiringSubscriptions(daysThreshold: number = 7) {
    try {
      const now = new Date();
      const futureDate = new Date(now.getTime() + daysThreshold * 24 * 60 * 60 * 1000);

      const expiringSubscriptions = await UserSubscription.find({
        status: SubscriptionStatus.ACTIVE,
        endDate: { $gte: now, $lte: futureDate },
      })
        .populate("userId", "email name")
        .populate("planId", "name");

      return expiringSubscriptions;
    } catch (error) {
      throw new ApiError(500, "Error fetching expiring subscriptions");
    }
  }

  /**
   * Handle subscription expiration
   * @param subscriptionId - The subscription's ID
   */
  static async expireSubscription(subscriptionId: string) {
    try {
      const subscription = await UserSubscription.findByIdAndUpdate(
        subscriptionId,
        {
          status: SubscriptionStatus.EXPIRED,
          isActive: false,
        },
        { new: true }
      );

      return subscription;
    } catch (error) {
      throw new ApiError(500, "Error expiring subscription");
    }
  }
}
