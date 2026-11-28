import mongoose from "mongoose";
import ApiError from "../utils/ApiError";
import Brand from "../modals/brand.model";
import Shipping from "../modals/shipping.model";
import { AdminRole } from "../modals/admin.model";
import Influencer from "../modals/influencer.model";
import Videographer from "../modals/videographer.model";
import { Campaign, UserRole } from "../modals/campaign.model";
import { User } from "../modals/user.model";
import { ShiprocketService } from "../config/shiprocket";
import AffiliateCode from "../modals/affiliateCode.model";
import { CommonService } from "./common.services";
import { CampaignAssignment } from "../modals/campaignAssignment.model";
import { CampaignPaymentService } from "./campaignPayment.service";
import { SubscriptionPlan } from "../modals/subscriptionPlan.model";
import { UserSubscription, SubscriptionStatus } from "../modals/userSubscription.model";
import { PlatformPricingSettings } from "../modals/platformPricingSettings.model";
import {
  notifyCampaignApplicationCreated,
  notifyCampaignAssignmentCreated,
  notifyCampaignAssignmentStatus,
  notifyCampaignCompleted,
  notifyCampaignActivated,
  notifyCampaignStatusUpdated,
} from "./notification.triggers";

const campaignService = new CommonService(Campaign);
const assignmentService = new CommonService(CampaignAssignment);

export class CampaignService {
  /**
   * Resolve creator ID and role based on user and request body
   */
  static async resolveCreator(
    user: any,
    body: any
  ): Promise<{ creatorId: string; creatorRole: UserRole } | null> {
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
      const brand = (await Brand.findOne({ userId: user._id }).lean()) as any;
      if (brand) {
        return {
          creatorId: brand._id.toString(),
          creatorRole: "brand",
        };
      }
    } else if (user?.role === "videographer") {
      const videographer = (await Videographer.findOne({
        userId: user._id,
      }).lean()) as any;
      if (videographer) {
        return {
          creatorId: videographer._id.toString(),
          creatorRole: "videographer",
        };
      }
    } else if (user?.role === "influencer") {
      const influencer = (await Influencer.findOne({
        userId: user._id,
      }).lean()) as any;
      if (influencer) {
        return {
          creatorId: influencer._id.toString(),
          creatorRole: "influencer",
        };
      }
    }

    return null;
  }

  /**
   * Normalize status string
   */
  static normalizeStatus(status?: string) {
    return status ? String(status).toLowerCase() : undefined;
  }

  /**
   * Extract S3 URLs from file uploads in payload
   */
  static extractS3Urls(payload: any) {
    // Ensure product exists
    if (!payload.product) {
      payload.product = {};
    }

    // Collect all product image URLs from bracket notation fields
    const productImageURLs: string[] = [];
    const keysToDelete: string[] = [];

    for (const key in payload) {
      // Match pattern: product[images][0], product[images][1], etc.
      if (key.match(/^product\[images\]\[\d+\]$/)) {
        const value = payload[key];
        // value is an array of file objects or URL strings
        if (Array.isArray(value) && value.length > 0) {
          const url = typeof value[0] === "string" ? value[0] : value[0]?.url;
          if (url) {
            productImageURLs.push(url);
          }
        }
        keysToDelete.push(key);
      }
    }

    // Remove bracket notation keys and set product.images
    keysToDelete.forEach((key) => delete payload[key]);
    if (productImageURLs.length > 0) {
      payload.product.images = productImageURLs;
    }

    // Handle flat productImages field
    if (payload.productImages && Array.isArray(payload.productImages)) {
      const imageURLs = payload.productImages.map((img: any) =>
        typeof img === "string" ? img : img.url
      );
      if (imageURLs.length > 0) {
        payload.product.images = imageURLs;
      }
      delete payload.productImages;
    }

    // Handle cover image
    if (payload.coverImage && Array.isArray(payload.coverImage)) {
      const coverImageUrl =
        typeof payload.coverImage[0] === "string"
          ? payload.coverImage[0]
          : payload.coverImage[0]?.url;
      if (coverImageUrl) {
        payload.coverImage = coverImageUrl;
      }
    }

    return payload;
  }

  /**
   * Parse deliverables counts from string to number
   */
  static parseDeliverables(deliverables: any) {
    if (deliverables && typeof deliverables === "object") {
      return {
        reelsCount: deliverables.reelsCount
          ? Number(deliverables.reelsCount)
          : 0,
        storiesCount: deliverables.storiesCount
          ? Number(deliverables.storiesCount)
          : 0,
        postsCount: deliverables.postsCount ? Number(deliverables.postsCount) : 0,
        videosCount: deliverables.videosCount
          ? Number(deliverables.videosCount)
          : 0,
      };
    }
    return deliverables;
  }

  /**
   * Resolve upload value from various sources
   */
  static resolveUploadValue(input: any): string | undefined {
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
  }

  /**
   * Validate if user can manage campaign
   */
  static async canManageCampaign(user: any, campaign: any): Promise<boolean> {
    try {
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (isAdmin) return true;

      if (!campaign.creatorId || !user?._id) return false;

      // Direct match: campaign creator ID matches user ID (fallback for backward compatibility)
      if (String(campaign.creatorId) === String(user._id)) {
        return true;
      }

      // Check if user is the creator based on campaign creator type
      if (campaign.creatorType === "brand") {
        const brand = (await Brand.findById(campaign.creatorId).lean()) as any;
        if (brand && String(brand.userId) === String(user._id)) return true;
        
        // Also check if user has a brand profile and it matches
        const userBrand = (await Brand.findOne({ userId: user._id }).lean()) as any;
        if (userBrand && String(userBrand._id) === String(campaign.creatorId)) return true;
      } else if (campaign.creatorType === "videographer") {
        const videographer = (await Videographer.findById(
          campaign.creatorId
        ).lean()) as any;
        if (videographer && String(videographer.userId) === String(user._id)) return true;
        
        // Also check if user has a videographer profile and it matches
        const userVideographer = (await Videographer.findOne({ userId: user._id }).lean()) as any;
        if (userVideographer && String(userVideographer._id) === String(campaign.creatorId)) return true;
      } else if (campaign.creatorType === "influencer") {
        const influencer = (await Influencer.findById(campaign.creatorId).lean()) as any;
        if (influencer && String(influencer.userId) === String(user._id)) return true;
        
        // Also check if user has an influencer profile and it matches
        const userInfluencer = (await Influencer.findOne({ userId: user._id }).lean()) as any;
        if (userInfluencer && String(userInfluencer._id) === String(campaign.creatorId)) return true;
      }

      return false;
    } catch (err) {
      console.error("[canManageCampaign] Error:", err);
      return false;
    }
  }

  /**
   * Prepare campaign creation payload with all validations
   */
  static prepareCampaignPayload(
    user: any,
    body: any,
    creatorId: string | null
  ) {
    const isAdmin =
      user?.role && Object.values(AdminRole).includes(user.role);

    let payload: any = {
      ...body,
    };

    if (creatorId) {
      payload.creatorId = creatorId;
    }

    // Extract S3 URLs from file uploads
    payload = this.extractS3Urls(payload);

    // Convert date strings to Date objects
    if (payload.startDate && typeof payload.startDate === "string") {
      payload.startDate = new Date(payload.startDate);
    }
    if (payload.endDate && typeof payload.endDate === "string") {
      payload.endDate = new Date(payload.endDate);
    }
    if (payload.deadlineDate && typeof payload.deadlineDate === "string") {
      payload.deadlineDate = new Date(payload.deadlineDate);
    }

    // Parse deliverables counts
    if (payload.deliverables) {
      payload.deliverables = this.parseDeliverables(payload.deliverables);
    }

    // Ensure maxAcceptors is set (required field)
    if (!payload.maxAcceptors) {
      payload.maxAcceptors = 1; // Default to 1 acceptor if not specified
    } else {
      payload.maxAcceptors = Number(payload.maxAcceptors);
    }

    // Calculate budget
    if (payload.perAcceptorAmount && payload.maxAcceptors) {
      payload.budget = Number(payload.perAcceptorAmount) * Number(payload.maxAcceptors);
    }

    // Ensure budget is a valid number
    if (!payload.budget) {
      payload.budget = 0;
    } else {
      payload.budget = Number(payload.budget);
    }

    // Ensure interests is an array
    if (!payload.interests) {
      payload.interests = [];
    } else if (!Array.isArray(payload.interests)) {
      payload.interests = [payload.interests];
    }

    // Handle content style document upload
    const contentStyleUrl = this.resolveUploadValue(
      payload.contentStyleDocument || payload.contentStyleUrl
    );
    if (contentStyleUrl !== undefined) {
      if (!payload.requirements) {
        payload.requirements = {};
      }
      payload.requirements.contentStyleUrl = contentStyleUrl;
    }

    // Ensure platforms is an array if provided
    if (payload.platforms && !Array.isArray(payload.platforms)) {
      payload.platforms = [payload.platforms];
    }

    console.log("Prepared campaign payload:", payload);
    // Normalize status
    if (payload.status) {
      payload.status = this.normalizeStatus(payload.status);
    }

    // Non-admins cannot directly set active/approved status
    if (!isAdmin && payload.status !== "draft") {
      console.log(`Non-admin user attempted to set status to ${payload.status}. Overriding to 'active'.`);
      payload.status = "pending";
    }
    console.log("Final campaign payload after status normalization:", payload);

    return payload;
  }

  /**
   * Create campaign with commission payment order
   * NEW FLOW:
   * 1. Campaign created
   * 2. Commission payment order created (₹1,000)
   * 3. Creator pays commission
   * 4. When first acceptor accepted, budget payment is triggered
   */
  static async createCampaign(user: any, body: any) {
    try {
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      const creatorId = new mongoose.Types.ObjectId(user._id);

      // Prepare payload
      let payload = this.prepareCampaignPayload(user, body, creatorId.toString());

      console.log("Received campaign creation request with payload:", payload);

      // Validate required fields
      const requiredFields = ["name", "creatorId", "maxAcceptors", "targetUser", "campaignType", "startDate", "endDate"];
      const missingFields = requiredFields.filter(field => !payload[field]);
      
      // Also check that budget is a valid number (can be 0)
      if (typeof payload.budget !== "number") {
        missingFields.push("budget");
      }
      
      if (missingFields.length > 0) {
        throw new ApiError(400, `Missing required fields: ${missingFields.join(", ")}`);
      }

      // Create campaign
      let doc;
      try {
        doc = await campaignService.create(payload);
      } catch (createErr) {
        console.error("Campaign creation error:", createErr);
        const mongoError = (createErr as any)?.message;
        if (mongoError?.includes("budget")) {
          throw new ApiError(400, `Budget validation error: ${mongoError}`);
        }
        throw createErr;
      }

      // Create COMMISSION payment order for paid campaigns
      // Budget payment will be created later when first acceptor is accepted
      if (doc.campaignType === "paid" && (doc as any).budget) {
        try {
          await CampaignPaymentService.createCommissionPaymentOrder(
            new mongoose.Types.ObjectId(doc._id.toString()),
            creatorId,
            (doc as any).budget,
            Number((doc as any).maxAcceptors) || 1,
          );
        } catch (paymentErr) {
          console.error("Commission payment order creation error:", paymentErr);
          // Log error but don't fail campaign creation
          console.warn("Failed to create commission payment order, continuing anyway");
        }
      }

      return doc;
    } catch (err) {
      console.error("Error creating campaign:", err);
      if (err instanceof ApiError) throw err;
      const errorMessage = (err as any)?.message || "Error creating campaign";
      throw new ApiError(500, errorMessage);
    }
  }

  /**
   * Check if user can view campaign and build query
   */
  static async buildCampaignListQuery(
    user: any,
    query: any,
    isPublic: boolean = false
  ) {
    const isAdmin =
      user?.role && Object.values(AdminRole).includes(user.role);

    const q: any = { ...query };

    if (isPublic) {
      // Public campaigns
      q.status = { $in: ["active", "approved"] };
    } else {
      // User's own campaigns
      const creator = await this.resolveCreator(user, {});
      if (creator) {
        q.creatorId = new mongoose.Types.ObjectId(creator.creatorId);
      } else if (!isAdmin) {
        throw new ApiError(403, "No campaigns found");
      }
    }

    return q;
  }

  /**
   * Get campaign by ID with access control
   */
  static async getCampaignById(campaignId: string, user: any) {
    try {
      const campaign = await campaignService.getById(campaignId, false, {
        lean: true,
      });
      if (!campaign) throw new ApiError(404, "Campaign not found");

      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      const canManage = isAdmin || (await this.canManageCampaign(user, campaign));

      // Creators can view their campaigns in ANY status
      // Non-creators can only see active/approved campaigns
      if (!canManage && !["active", "approved"].includes((campaign as any).status)) {
        throw new ApiError(403, "Forbidden - Campaign is not published yet");
      }

      return campaign;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(404, "Campaign not found");
    }
  }

  /**
   * Update campaign with validation
   */
  static async updateCampaign(campaignId: string, user: any, body: any) {
    try {
      const campaign = await campaignService.getById(campaignId, false);
      if (!campaign) throw new ApiError(404, "Campaign not found");

      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (!isAdmin && campaign.status !== "pending") {
        throw new ApiError(400, "Only pending campaigns can be updated");
      }

      const canManage = await this.canManageCampaign(user, campaign);
      if (!canManage) throw new ApiError(403, "Forbidden");

      // Prepare update payload
      let payload = this.prepareCampaignPayload(user, body, null);

      const previousStatus = String((campaign as any).status || "").toLowerCase();

      // Don't allow changing creatorId or creatorType
      delete payload.creatorId;
      delete payload.creatorType;

      const updated = await campaignService.updateById(campaignId, payload);

      const updatedStatus = String((updated as any).status || "").toLowerCase();
      if (
        previousStatus &&
        updatedStatus &&
        previousStatus !== updatedStatus &&
        ["pending", "active", "completed", "cancelled"].includes(updatedStatus)
      ) {
        if (updatedStatus === "active") {
          await notifyCampaignActivated({
            campaignId: String(updated._id),
          });
        } else if (updatedStatus === "completed") {
          await notifyCampaignCompleted({ campaignId });
        } else {
          await notifyCampaignStatusUpdated({
            campaignId: String(updated._id),
            previousStatus,
            nextStatus: updatedStatus,
          });
        }
      }
      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error updating campaign");
    }
  }

  /**
   * Delete campaign with validation
   */
  static async deleteCampaign(campaignId: string, user: any) {
    try {
      const campaign = await campaignService.getById(campaignId, false);
      if (!campaign) throw new ApiError(404, "Campaign not found");

      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (!isAdmin && campaign.status !== "pending") {
        throw new ApiError(400, "Only pending campaigns can be deleted");
      }

      const canManage = await this.canManageCampaign(user, campaign);
      if (!canManage) throw new ApiError(403, "Forbidden");

      // Cannot delete if has acceptors
      if ((campaign as any).acceptors && (campaign as any).acceptors.length > 0) {
        throw new ApiError(
          400,
          "Cannot delete campaign with existing assignments"
        );
      }

      const deleted = await campaignService.deleteById(campaignId);
      return deleted;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error deleting campaign");
    }
  }

  /**
   * Invite user to campaign with validation
   */
  static async inviteAcceptor(
    user: any,
    campaignId: string,
    body: any
  ) {
    try {
      const { acceptorId, acceptorRole, deliverables, agreedFee } = body;

      if (!acceptorId || !acceptorRole) {
        throw new ApiError(400, "acceptorId and acceptorRole are required");
      }

      const campaign = await Campaign.findById(campaignId);
      if (!campaign) throw new ApiError(404, "Campaign not found");

      // Verify user is the creator
      const canManage = await this.canManageCampaign(user, campaign);
      if (!canManage) throw new ApiError(403, "Forbidden");

      // Check if campaign has reached max acceptors limit
      const currentAcceptorCount = (campaign.acceptors || []).length;
      if (currentAcceptorCount >= (campaign as any).maxAcceptors) {
        throw new ApiError(
          400,
          `Cannot add more acceptors. Campaign limit is ${(campaign as any).maxAcceptors} acceptors. Current: ${currentAcceptorCount}`
        );
      }

      // Resolve acceptor profile ID based on role
      let acceptorProfileId: string | null = null;
      if (acceptorRole === "influencer" || acceptorRole === "videographer") {
        const profileModel: any =
          acceptorRole === "videographer" ? Videographer : Influencer;
        const profile = (await profileModel.findOne({
          userId: new mongoose.Types.ObjectId(acceptorId),
        }).lean()) as any;
        if (!profile)
          throw new ApiError(404, `${acceptorRole} profile not found`);
        acceptorProfileId = profile._id.toString();
      } else {
        acceptorProfileId = acceptorId;
      }

      if (!acceptorProfileId)
        throw new ApiError(400, "Unable to resolve acceptor profile");

      // Check if acceptor already has assignment
      const existing = await CampaignAssignment.findOne({
        campaign: campaignId,
        acceptorId: new mongoose.Types.ObjectId(acceptorProfileId),
      });

      if (existing && existing.acceptanceStatus !== "rejected") {
        throw new ApiError(400, "Assignment already exists");
      }

      // Update existing or create new
      if (existing) {
        existing.acceptanceStatus = "pending";
        existing.deliverables = deliverables ?? existing.deliverables;
        existing.agreedFee = agreedFee ?? existing.agreedFee;
        await existing.save();
        await notifyCampaignAssignmentCreated({ assignmentId: String(existing._id) });
        return { assignment: existing, isNew: false };
      }

      // Create new assignment
      const payload = {
        campaign: campaignId,
        acceptorId: new mongoose.Types.ObjectId(acceptorProfileId),
        acceptorRole: acceptorRole as UserRole,
        acceptanceStatus: "pending",
        status: "invited",
        deliverables: deliverables ?? [],
        agreedFee,
      };

      const assignment = await CampaignAssignment.create(payload);
      await notifyCampaignAssignmentCreated({ assignmentId: String(assignment._id) });
      return { assignment, isNew: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error inviting acceptor");
    }
  }

  /**
   * Accept campaign invitation
   */
  static async acceptInvitation(
    user: any,
    assignmentId: string
  ) {
    try {
      const assignment = await CampaignAssignment.findById(assignmentId);
      if (!assignment) throw new ApiError(404, "Assignment not found");

      if (
        assignment.acceptanceStatus !== "pending" &&
        assignment.acceptanceStatus !== "rejected"
      ) {
        throw new ApiError(
          400,
          `Cannot accept. Current status: ${assignment.acceptanceStatus}`
        );
      }

      // Verify user is the acceptor
      let isValidAcceptor = false;
      if (assignment.acceptorRole === "brand") {
        const brand = (await Brand.findById(assignment.acceptorId).lean()) as any;
        isValidAcceptor = !!brand && brand.userId.toString() === user._id.toString();
      } else if (assignment.acceptorRole === "videographer") {
        const videographer = (await Videographer.findById(assignment.acceptorId).lean()) as any;
        isValidAcceptor =
          !!videographer && videographer.userId.toString() === user._id.toString();
      } else {
        const acceptorProfile = (await Influencer.findById(assignment.acceptorId).lean()) as any;
        isValidAcceptor =
          !!acceptorProfile &&
          acceptorProfile.userId.toString() === user._id.toString();
      }

      if (!isValidAcceptor) {
        throw new ApiError(403, "Forbidden");
      }

      assignment.acceptanceStatus = "accepted";
      assignment.acceptedDate = new Date();
      assignment.status = "assigned";
      await assignment.save();
      await notifyCampaignAssignmentStatus({
        assignmentId: String(assignment._id),
        status: "accepted",
      });

      // Update campaign acceptors
      const campaign = await Campaign.findById(assignment.campaign);
      if (campaign) {
        // Check if this is the first acceptor being accepted
        const previouslyAcceptedCount = (campaign.acceptors || []).filter(
          (acc: any) => acc.acceptanceStatus === "accepted"
        ).length;

        if (!(campaign.acceptors || []).includes(assignment.acceptorId)) {
          (campaign as any).acceptors = [
            ...(campaign.acceptors || []),
            {
              acceptorId: assignment.acceptorId,
              acceptorRole: assignment.acceptorRole,
              invitationType: assignment.invitationType,
              acceptanceStatus: "accepted",
              acceptedAt: new Date(),
            },
          ];
        }

        // TRIGGER BUDGET PAYMENT for FIRST acceptor ONLY
        if (
          previouslyAcceptedCount === 0 && 
          campaign.campaignType === "paid" &&
          (campaign as any).budgetPaymentStatus !== "paid" &&
          (campaign as any).budgetPaymentPending !== false
        ) {
          // Create budget payment order for first acceptor
          try {
            await CampaignPaymentService.createBudgetPaymentOrder(
              new mongoose.Types.ObjectId((campaign as any)._id.toString()),
              new mongoose.Types.ObjectId((campaign as any).creatorId.toString()),
              Number((campaign as any).budget),
              Number((campaign as any).maxAcceptors) || 1
            );
            
            // Update campaign to mark budget payment as triggered
            campaign.budgetPaymentTriggeredAt = new Date();
            campaign.budgetPaymentPending = true; // Still pending until payment is verified
          } catch (error) {
            console.error("Error creating budget payment order:", error);
            // Don't fail the acceptance, just log the error
            // The creator can manually trigger payment later
          }
        }

        await campaign.save();
      }

      return assignment;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error accepting invitation");
    }
  }

  /**
   * Reject campaign invitation
   */
  static async rejectInvitation(
    user: any,
    assignmentId: string
  ) {
    try {
      const assignment = await CampaignAssignment.findById(assignmentId);
      if (!assignment) throw new ApiError(404, "Assignment not found");

      if (assignment.acceptanceStatus !== "pending") {
        throw new ApiError(400, "Only pending invitations can be rejected");
      }

      // Verify user is the acceptor
      let isValidAcceptor = false;
      if (assignment.acceptorRole === "brand") {
        const brand = (await Brand.findById(assignment.acceptorId).lean()) as any;
        isValidAcceptor = !!brand && brand.userId.toString() === user._id.toString();
      } else if (assignment.acceptorRole === "videographer") {
        const videographer = (await Videographer.findById(assignment.acceptorId).lean()) as any;
        isValidAcceptor =
          !!videographer && videographer.userId.toString() === user._id.toString();
      } else {
        const acceptorProfile = (await Influencer.findById(assignment.acceptorId).lean()) as any;
        isValidAcceptor =
          !!acceptorProfile &&
          acceptorProfile.userId.toString() === user._id.toString();
      }

      if (!isValidAcceptor) {
        throw new ApiError(403, "Forbidden");
      }

      assignment.acceptanceStatus = "rejected";
      assignment.rejectedDate = new Date();
      assignment.status = "rejected";
      await assignment.save();
      await notifyCampaignAssignmentStatus({
        assignmentId: String(assignment._id),
        status: "rejected",
      });

      return assignment;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error rejecting invitation");
    }
  }

  /**
   * Apply for campaign
   */
  static async applyForCampaign(
    user: any,
    campaignId: string,
    body: any
  ) {
    try {
      const campaign = await Campaign.findById(campaignId);
      if (!campaign) throw new ApiError(404, "Campaign not found");

      if (campaign.status !== "active") {
        throw new ApiError(400, "Campaign is not active");
      }

      // Verify user is influencer/videographer
      const creatorProfile =
        user.role === "videographer"
          ? ((await Videographer.findOne({ userId: user._id })) as any)
          : ((await Influencer.findOne({ userId: user._id })) as any);
      if (!creatorProfile) {
        throw new ApiError(
          400,
          user.role === "videographer"
            ? "Videographer profile not found"
            : "Influencer profile not found"
        );
      }

      // Check if already applied
      const existing = await CampaignAssignment.findOne({
        campaign: campaignId,
        acceptorId: creatorProfile._id,
      });

      if (existing && existing.acceptanceStatus !== "rejected") {
        throw new ApiError(400, "You have already applied to this campaign");
      }

      // ==================== SUBSCRIPTION LIMIT CHECK ====================
      // Check if subscriptions are enabled globally
      const platformSettings = await PlatformPricingSettings.findOne({ key: "global" });
      if (platformSettings?.subscription?.enabled) {
        // Get user's active subscription
        const userSubscription = await UserSubscription.findOne({
          userId: user._id,
          status: SubscriptionStatus.ACTIVE,
          endDate: { $gt: new Date() },
        }).populate("planId");

        if (userSubscription) {
          const plan: any = userSubscription.planId;
          
          // Check if plan has manual application limit
          if (plan?.limitType === "manual" && plan?.applicationLimit) {
            // Count active/pending applications for this user
            const applicationCount = await CampaignAssignment.countDocuments({
              acceptorId: creatorProfile._id,
              status: { $in: ["invited", "accepted", "in_progress", "submitted", "approved"] },
            });

            if (applicationCount >= plan.applicationLimit) {
              throw new ApiError(
                403,
                `You have reached the maximum number of campaign applications (${plan.applicationLimit}) allowed by your subscription plan. Upgrade your subscription or wait for existing applications to complete.`
              );
            }
          }
        }
      }

      const payload = {
        campaign: campaignId,
        acceptorId: creatorProfile._id,
        acceptorRole: user.role,
        acceptanceStatus: "pending",
        applicationStatus: "applied",
        deliverables: body.deliverables || [],
        agreedFee: body.agreedFee,
      };

      const assignment = await CampaignAssignment.create(payload);
      await notifyCampaignApplicationCreated({ assignmentId: String(assignment._id) });
      return assignment;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error applying for campaign");
    }
  }

  /**
   * Build filter for listing public campaigns with filters
   */
  static buildPublicCampaignFilter(query: any) {
    const filter: any = { status: "active" };

    const {
      audienceScope,
      followerRange,
      campaignType,
      interests,
      location,
      campaignFor,
    } = query;

    if (audienceScope) filter.audienceScope = audienceScope;
    if (followerRange) filter.followerRange = followerRange;
    if (campaignType) filter.campaignType = campaignType;
    if (interests) {
      filter.interests = {
        $in: Array.isArray(interests) ? interests : [interests],
      };
    }
    if (location) {
      filter.audienceLocations = {
        $in: Array.isArray(location) ? location : [location],
      };
    }
    if (campaignFor && ["influencer", "videographer"].includes(campaignFor)) {
      filter.targetUser = campaignFor;
    }

    return filter;
  }

  /**
   * Get list of public campaigns
   */
  static async listPublicCampaigns(query: any) {
    try {
      const filter = this.buildPublicCampaignFilter(query);

      const result = await campaignService.getAll(
        { ...query, status: undefined, campaignFor: undefined },
        [
          { $match: filter },
          {
            $lookup: {
              from: "brands",
              localField: "creatorId",
              foreignField: "_id",
              as: "creatorData",
            },
          },
          {
            $unwind: {
              path: "$creatorData",
              preserveNullAndEmptyArrays: true,
            },
          },
        ]
      );

      return result;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error fetching public campaigns");
    }
  }

  /**
   * Get list of user's campaigns with role-based filtering
   */
  static async listUserCampaigns(user: any, query: any) {
    try {
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);

      const filter: any = {};

      // Only filter by status if provided
      const statusParam = this.normalizeStatus(
        (query as any).status as string
      );
      if (statusParam) {
        filter.status = statusParam;
      }

      // Filter by targetUser if provided
      const targetUserParam = query.targetUser as string;
      if (targetUserParam && ["influencer", "videographer"].includes(targetUserParam)) {
        filter.targetUser = targetUserParam;
      }

      // If not admin, filter by creatorId - get ONLY their campaigns
      if (!isAdmin && user?._id) {
        filter.creatorId = new mongoose.Types.ObjectId(user._id);
      }

      const result = await campaignService.getAll(
        { ...query, status: undefined, targetUser: undefined },
        [
          { $match: filter },
          // Return ALL fields without limiting with $project
        ]
      );

      return result;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error fetching campaigns");
    }
  }
}
