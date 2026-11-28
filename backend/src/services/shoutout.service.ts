import mongoose from "mongoose";
import ApiError from "../utils/ApiError";
import Shoutout, { IShoutout, ShoutoutApplication } from "../modals/shoutout.model";
import { User, UserRole, UserStatus } from "../modals/user.model";
import { CommonService } from "./common.services";
import Influencer from "../modals/influencer.model";
import Videographer from "../modals/videographer.model";
import { PlatformPricingSettingsService } from "./platformPricingSettings.service";
import Brand from "../modals/brand.model";
import {
  notifyShoutoutApplicationCreated,
  notifyShoutoutApplicationStatus,
  notifyShoutoutStatusUpdate,
} from "./notification.triggers";

const shoutoutService = new CommonService(Shoutout);
const userService = new CommonService(User);
const influencerService = new CommonService(Influencer);
const videographerService = new CommonService(Videographer);
const applicationService = new CommonService(ShoutoutApplication);

const safeStringExpression = (path: string) => ({
  $cond: [
    { $isArray: path },
    { $ifNull: [{ $arrayElemAt: [path, 0] }, ""] },
    { $ifNull: [path, ""] },
  ],
});

export class ShoutoutService {
  private static normalizeCreatorRole(creatorRole: string) {
    if (creatorRole === "brand") return "brand";
    if (creatorRole === "influencer") return "influencer";
    if (creatorRole === "videographer") return "videographer";
    return "user";
  }

  private static canReceiveShoutouts(role: string) {
    return (
      role === UserRole.BRAND ||
      role === UserRole.INFLUENCER ||
      role === UserRole.VIDEOGRAPHER
    );
  }

  /**
   * Validate required fields for shoutout creation
   */
  static async validateCreateShoutoutInput(body: any) {
    const {
      name,
      mode,
      message,
      shoutoutType,
      targetUserType,
      shoutoutForId,
      deliveryDate,
    } = body;
    const budget = Number(body.budget);
    // Basic field validation
    if (!name) throw new ApiError(400, "name is required");
    if (!mode) throw new ApiError(400, "mode is required (wishes or event)");
    if (!message) throw new ApiError(400, "message is required");
    if (!shoutoutType)
      throw new ApiError(
        400,
        "shoutoutType is required (celebrity or general)"
      );

    // Celebrity shoutout validation
    if (shoutoutType === "celebrity" && !shoutoutForId) {
      throw new ApiError(400, "shoutoutForId is required for celebrity shoutout");
    }

    // Target user type validation
    if (!targetUserType)
      throw new ApiError(
        400,
        "targetUserType is required (influencer, videographer or brand)"
      );
    if (
      targetUserType !== UserRole.INFLUENCER &&
      targetUserType !== UserRole.VIDEOGRAPHER &&
      targetUserType !== UserRole.BRAND
    ) {
      throw new ApiError(
        400,
        "targetUserType must be either 'influencer', 'videographer' or 'brand'"
      );
    }

    // Budget is resolved from global pricing settings, but if provided it must be valid
    if (
      body.budget !== undefined &&
      body.budget !== null &&
      body.budget !== "" &&
      (!Number.isFinite(budget) || budget < 0)
    ) {
      throw new ApiError(400, "budget must be a valid non-negative number");
    }

    // DeliveryDate validation
    if (!deliveryDate) throw new ApiError(400, "deliveryDate is required");
    const deliveryDateObj = new Date(deliveryDate);
    if (isNaN(deliveryDateObj.getTime())) {
      throw new ApiError(400, "Invalid deliveryDate format");
    }
  }

  /**
   * Validate celebrity shoutout target profile (influencer/videographer/brand)
   */
  static async validateCelebrityTargetProfile(
    profileId: string,
    targetUserType: string
  ) {
    try {
      let profile: any;
      let targetUser: any;

      if (targetUserType === UserRole.INFLUENCER) {
        profile = await Influencer.findById(profileId).select("userId").lean();
      } else if (targetUserType === UserRole.VIDEOGRAPHER) {
        profile = await Videographer.findById(profileId).select("userId").lean();
      } else if (targetUserType === UserRole.BRAND) {
        profile = await Brand.findById(profileId).select("userId").lean();
      }

      if (!profile) {
        throw new ApiError(404, "Target profile not found");
      }

      // Get and validate the associated user
      targetUser = await User.findById(profile.userId).lean();
      if (!targetUser) {
        throw new ApiError(404, "Target user not found");
      }
      if (targetUser.status !== UserStatus.ACTIVE) {
        throw new ApiError(400, "Target user is not active");
      }
      if (targetUser.role !== targetUserType) {
        throw new ApiError(
          400,
          `Target user role (${targetUser.role}) does not match targetUserType (${targetUserType})`
        );
      }
      return profileId;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(404, "Error validating target profile");
    }
  }

  private static async getCelebrityShoutoutPricingOverrides(
    targetUserType: string,
    profileId: string,
  ) {
    if (targetUserType !== UserRole.INFLUENCER) {
      return undefined;
    }

    const influencer = await Influencer.findById(profileId)
      .select("shoutout")
      .lean();

    return influencer?.shoutout
      ? {
          voiceMinPrice: influencer.shoutout.voiceMinPrice,
          videoMinPrice: influencer.shoutout.videoMinPrice,
          textMinPrice: influencer.shoutout.textMinPrice,
        }
      : undefined;
  }

  /**
   * Create a shoutout with all validations and business logic
   */
  static async createShoutout(creatorId: string, creatorRole: string, body: any) {
    try {
      // Validate input
      await ShoutoutService.validateCreateShoutoutInput(body);
      const normalizedCreatorRole = ShoutoutService.normalizeCreatorRole(
        creatorRole
      );

      const {
        shoutoutType,
        targetUserType,
        shoutoutForId,
        name,
        mode,
        message,
        occasion,
        tone,
        wishTypes,
        eventType,
        location,
        contactNumber,
        referenceImage,
        deliveryDate,
        instructions,
      } = body;

      // Extract referenceImage URL from S3 upload object if it's an array
      let referenceImageUrl = referenceImage;
      if (Array.isArray(referenceImage) && referenceImage.length > 0) {
        referenceImageUrl = referenceImage[0].url;
      }

      // For celebrity shoutout, validate target profile
      let resolvedShoutoutForId = shoutoutForId;
      if (shoutoutType === "celebrity" && shoutoutForId) {
        resolvedShoutoutForId = await ShoutoutService.validateCelebrityTargetProfile(
          shoutoutForId,
          targetUserType
        );
      }

      const pricingOverrides =
        shoutoutType === "celebrity" && resolvedShoutoutForId
          ? await ShoutoutService.getCelebrityShoutoutPricingOverrides(
              targetUserType,
              resolvedShoutoutForId,
            )
          : undefined;

      // Parse budget as number (frontend may send as string)
      const providedBudget =
        typeof body.budget === "number" ? body.budget : Number(body.budget);
      const budget = PlatformPricingSettingsService.resolveShoutoutBaseAmount(
        body.typeOfShoutout,
        Number.isFinite(providedBudget) ? providedBudget : 0,
        pricingOverrides,
      );

      // Create shoutout with profile ID from body
      const shoutout = await shoutoutService.create({
        creatorId,
        creatorRole: normalizedCreatorRole,
        shoutoutType,
        targetUserType,
        shoutoutForId:
          shoutoutType === "celebrity" ? resolvedShoutoutForId : undefined,
        name,
        mode,
        message,
        occasion: occasion || instructions,
        tone,
        wishTypes,
        eventType,
        location,
        contactNumber,
        referenceImage: referenceImageUrl,
        deliveryDate: new Date(deliveryDate),
        budget,
        status: "pending",
        paymentStatus: "pending",
      });

      return shoutout;
    } catch (err) {
      console.error("Shoutout creation error:", err);
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error creating shoutout");
    }
  }

  /**
   * Accept a celebrity shoutout (influencer/videographer/brand only)
   */
  static async acceptShoutout(userId: string, shoutoutId: string) {
    try {
      // Verify user can receive shoutouts
      const user = await userService.getById(userId, false, { lean: true });
      if (!user || !ShoutoutService.canReceiveShoutouts(user.role)) {
        throw new ApiError(403, "Only influencers, videographers and brands allowed");
      }

      // Get user's profile ID based on role (shoutoutForId is profile ID, not userId)
      let profileId: string | null = null;
      
      if (user.role === UserRole.INFLUENCER) {
        const influencer = (await Influencer.findOne({ userId }).select("_id").lean()) as any;
        profileId = influencer ? String(influencer._id) : null;
      } else if (user.role === UserRole.VIDEOGRAPHER) {
        const videographer = (await Videographer.findOne({ userId }).select("_id").lean()) as any;
        profileId = videographer ? String(videographer._id) : null;
      } else if (user.role === UserRole.BRAND) {
        const brand = (await Brand.findOne({ userId }).select("_id").lean()) as any;
        profileId = brand ? String(brand._id) : null;
      }

      if (!profileId) {
        throw new ApiError(403, "User profile not found");
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(shoutoutId, false);
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify this shoutout is for the current user's profile
      if (String(shoutout.shoutoutForId) !== String(profileId)) {
        throw new ApiError(403, "This shoutout is not for you");
      }

      // Check if not expired
      if (shoutout.deadline && shoutout.deadline.getTime() < Date.now()) {
        await shoutoutService.updateById(shoutoutId, { status: "expired" });
        throw new ApiError(400, "Shoutout expired");
      }

      // Check status
      if (shoutout.status !== "pending") {
        throw new ApiError(400, "Can only accept pending shoutouts");
      }

      // Update status
      const updated = await shoutoutService.updateById(shoutoutId, {
        status: "accepted",
      });

      await notifyShoutoutStatusUpdate({
        shoutoutId: String(updated._id),
        status: "accepted",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error accepting shoutout");
    }
  }

  /**
   * Reject a celebrity shoutout
   */
  static async rejectShoutout(userId: string, shoutoutId: string) {
    try {
      // Verify user can receive shoutouts
      const user = await userService.getById(userId, false, { lean: true });
      if (!user || !ShoutoutService.canReceiveShoutouts(user.role)) {
        throw new ApiError(403, "Only influencers, videographers and brands allowed");
      }

      // Get user's profile ID based on role
      let profileId: string | null = null;
      
      if (user.role === UserRole.INFLUENCER) {
        const influencer = (await Influencer.findOne({ userId }).select("_id").lean()) as any;
        profileId = influencer ? String(influencer._id) : null;
      } else if (user.role === UserRole.VIDEOGRAPHER) {
        const videographer = (await Videographer.findOne({ userId }).select("_id").lean()) as any;
        profileId = videographer ? String(videographer._id) : null;
      } else if (user.role === UserRole.BRAND) {
        const brand = (await Brand.findOne({ userId }).select("_id").lean()) as any;
        profileId = brand ? String(brand._id) : null;
      }

      if (!profileId) {
        throw new ApiError(403, "User profile not found");
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(shoutoutId, false);
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify this shoutout is for the current user's profile
      if (String(shoutout.shoutoutForId) !== String(profileId)) {
        throw new ApiError(403, "This shoutout is not for you");
      }

      // Check status
      if (shoutout.status !== "pending") {
        throw new ApiError(400, "Can only reject pending shoutouts");
      } 

      const isPaid = shoutout.paymentStatus === "paid";

      // Update status
      const updated = await shoutoutService.updateById(shoutoutId, {
        status: isPaid ? "cancelled" : "rejected",
        paymentStatus: isPaid ? "refunded" : shoutout.paymentStatus,
        ...(isPaid ? {} : { rejectedAt: new Date() }),
        paymentDetails: isPaid
          ? {
              ...(shoutout.paymentDetails || {}),
              status: "refunded",
              refundedAt: new Date(),
            }
          : shoutout.paymentDetails,
      });

      await notifyShoutoutStatusUpdate({
        shoutoutId: String(updated._id),
        status: isPaid ? "cancelled" : "rejected",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error rejecting shoutout");
    }
  }

  /**
   * Submit work for a shoutout (as acceptor)
   */
  static async submitWork(
    userId: string,
    shoutoutId: string,
    videoUrl: string
  ) {
    try {
      // Verify user can receive shoutouts
      const user = await userService.getById(userId, false, { lean: true });
      if (!user || !ShoutoutService.canReceiveShoutouts(user.role)) {
        throw new ApiError(403, "Only influencers, videographers and brands allowed");
      }

      // Get user's profile ID based on role
      let profileId: string | null = null;
      
      if (user.role === UserRole.INFLUENCER) {
        const influencer = (await Influencer.findOne({ userId }).select("_id").lean()) as any;
        profileId = influencer ? String(influencer._id) : null;
      } else if (user.role === UserRole.VIDEOGRAPHER) {
        const videographer = (await Videographer.findOne({ userId }).select("_id").lean()) as any;
        profileId = videographer ? String(videographer._id) : null;
      } else if (user.role === UserRole.BRAND) {
        const brand = (await Brand.findOne({ userId }).select("_id").lean()) as any;
        profileId = brand ? String(brand._id) : null;
      }

      if (!profileId) {
        throw new ApiError(403, "User profile not found");
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(shoutoutId, false);
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify this shoutout is for the current user's profile
      if (String(shoutout.shoutoutForId) !== String(profileId)) {
        throw new ApiError(403, "This shoutout is not for you");
      }

      // Check status
      if (shoutout.status !== "accepted") {
        throw new ApiError(400, "Can only submit work for accepted shoutouts");
      }

      // Update with video
      const updated = await shoutoutService.updateById(shoutoutId, {
        videoUrl,
        status: "recording",
        submissionDate: new Date(),
      });

      await notifyShoutoutStatusUpdate({
        shoutoutId: String(updated._id),
        status: "recording",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error submitting work");
    }
  }

  /**
   * Approve work (creator only)
   */
  static async approveWork(creatorId: string, shoutoutId: string) {
    try {
      // Get shoutout
      const shoutout = await shoutoutService.getById(shoutoutId, false);
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify creator
      if (String(shoutout.creatorId) !== String(creatorId)) {
        throw new ApiError(403, "Only creator can approve");
      }

      // Check status
      if (shoutout.status !== "recording") {
        throw new ApiError(400, "Can only approve work that is in recording status");
      }

      // Update status
      const updated = await shoutoutService.updateById(shoutoutId, {
        status: "completed",
        approvedAt: new Date(),
      });

      await notifyShoutoutStatusUpdate({
        shoutoutId: String(updated._id),
        status: "completed",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error approving work");
    }
  }

  /**
   * Request revision (creator only)
   */
  static async requestRevision(
    creatorId: string,
    shoutoutId: string,
    revisionNotes: string
  ) {
    try {
      // Get shoutout
      const shoutout = await shoutoutService.getById(shoutoutId, false);
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify creator
      if (String(shoutout.creatorId) !== String(creatorId)) {
        throw new ApiError(403, "Only creator can request revision");
      }

      // Check status
      if (shoutout.status !== "recording") {
        throw new ApiError(400, "Can only request revision for work in recording status");
      }

      // Update status
      const updated = await shoutoutService.updateById(shoutoutId, {
        status: "revision_requested",
        revisionNotes,
        revisionsCount: (shoutout.revisionsCount || 0) + 1,
      });

      await notifyShoutoutStatusUpdate({
        shoutoutId: String(updated._id),
        status: "revision requested",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error requesting revision");
    }
  }

  /**
   * Apply for a general shoutout
   */
  static async applyForShoutout(userId: string, shoutoutId: string) {
    try {
      // Verify user can apply for shoutouts
      const user = await userService.getById(userId, false, { lean: true });
      if (!user || !ShoutoutService.canReceiveShoutouts(user.role)) {
        throw new ApiError(403, "Only influencers, videographers and brands allowed");
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(shoutoutId, false);
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Check if general shoutout
      if (shoutout.shoutoutType !== "general") {
        throw new ApiError(400, "Can only apply for general shoutouts");
      }

      // Check if target type matches user role
      if (shoutout.targetUserType !== user.role) {
        throw new ApiError(
          400,
          `This shoutout is for ${shoutout.targetUserType}s only`
        );
      }

      // Check if already applied
      const existingApplication = await applicationService.getAll({
        shoutoutId,
        applicantId: userId,
        pagination: "false",
      }) as any;
      if (existingApplication?.result?.[0] || Array.isArray(existingApplication) && existingApplication[0]) {
        throw new ApiError(400, "You have already applied for this shoutout");
      }

      // Create application
      const application = await applicationService.create({
        shoutoutId,
        applicantId: userId,
        applicantRole: user.role,
        status: "pending",
        applicationType: "applied",
        paymentStatus: "pending",
        revisionsCount: 0,
      });

      // Add application to shoutout
      await (Shoutout as any).updateOne(
        { _id: shoutoutId },
        { $push: { applications: application._id } }
      );

      await notifyShoutoutApplicationCreated({
        applicationId: String(application._id),
      });

      return application;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error applying for shoutout");
    }
  }

  /**
   * Accept an application (creator only)
   */
  static async acceptApplication(creatorId: string, applicationId: string) {
    try {
      // Get application
      const application = await applicationService.getById(
        applicationId,
        false
      ) as any;
      if (!application) {
        throw new ApiError(404, "Application not found");
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(
        String(application.shoutoutId),
        false
      );
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify creator
      if (String(shoutout.creatorId) !== String(creatorId)) {
        throw new ApiError(403, "Only creator can accept applications");
      }

      // Check application status
      if (application.status !== "pending") {
        throw new ApiError(400, "Can only accept pending applications");
      }

      // Update application
      const updated = await applicationService.updateById(applicationId, {
        status: "accepted",
        acceptedAt: new Date(),
      });

      await notifyShoutoutApplicationStatus({
        applicationId: String(updated._id),
        status: "accepted",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error accepting application");
    }
  }

  /**
   * Reject an application (creator only)
   */
  static async rejectApplication(creatorId: string, applicationId: string) {
    try {
      // Get application
      const application = await applicationService.getById(
        applicationId,
        false
      ) as any;
      if (!application) {
        throw new ApiError(404, "Application not found");
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(
        String(application.shoutoutId),
        false
      );
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify creator
      if (String(shoutout.creatorId) !== String(creatorId)) {
        throw new ApiError(403, "Only creator can reject applications");
      }

      // Check application status
      if (application.status !== "pending") {
        throw new ApiError(400, "Can only reject pending applications");
      }

      // Update application
      const updated = await applicationService.updateById(applicationId, {
        status: "rejected",
        rejectedAt: new Date(),
      });

      await notifyShoutoutApplicationStatus({
        applicationId: String(updated._id),
        status: "rejected",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error rejecting application");
    }
  }

  /**
   * Submit video for an application (applicant only)
   */
  static async submitApplicationVideo(
    userId: string,
    applicationId: string,
    videoUrl: string
  ) {
    try {
      // Get application
      const application = await applicationService.getById(
        applicationId,
        false
      ) as any;
      if (!application) {
        throw new ApiError(404, "Application not found");
      }

      // Verify applicant
      if (String(application.applicantId) !== String(userId)) {
        throw new ApiError(403, "You can only submit for your own applications");
      }

      // Check application status
      if (application.status !== "accepted") {
        throw new ApiError(400, "Application must be accepted before submitting video");
      }

      // Update application
      const updated = await applicationService.updateById(applicationId, {
        videoUrl,
        submissionDate: new Date(),
        status: "recording",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error submitting application video");
    }
  }

  /**
   * Approve application work (creator only)
   */
  static async approveApplicationWork(
    creatorId: string,
    applicationId: string
  ) {
    try {
      // Get application
      const application = await applicationService.getById(
        applicationId,
        false
      ) as any;
      if (!application) {
        throw new ApiError(404, "Application not found");
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(
        String(application.shoutoutId),
        false
      );
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify creator
      if (String(shoutout.creatorId) !== String(creatorId)) {
        throw new ApiError(403, "Only creator can approve applications");
      }

      // Check status
      if (application.status !== "recording") {
        throw new ApiError(400, "Can only approve work in recording status");
      }

      // Update application
      const updated = await applicationService.updateById(applicationId, {
        status: "completed",
        approvedAt: new Date(),
      });

      await notifyShoutoutApplicationStatus({
        applicationId: String(updated._id),
        status: "completed",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error approving application work");
    }
  }

  /**
   * Request revision for application (creator only)
   */
  static async requestApplicationRevision(
    creatorId: string,
    applicationId: string,
    revisionNotes: string
  ) {
    try {
      // Get application
      const application = await applicationService.getById(
        applicationId,
        false
      ) as any;
      if (!application) {
        throw new ApiError(404, "Application not found");
      }

      // Get shoutout
      const shoutout = await shoutoutService.getById(
        String(application.shoutoutId),
        false
      );
      if (!shoutout) {
        throw new ApiError(404, "Shoutout not found");
      }

      // Verify creator
      if (String(shoutout.creatorId) !== String(creatorId)) {
        throw new ApiError(403, "Only creator can request revisions");
      }

      // Check status
      if (application.status !== "recording") {
        throw new ApiError(400, "Can only request revision for work in recording status");
      }

      // Update application
      const updated = await applicationService.updateById(applicationId, {
        status: "revision_requested",
        revisionNotes,
        revisionsCount: (application.revisionsCount || 0) + 1,
      });

      await notifyShoutoutApplicationStatus({
        applicationId: String(updated._id),
        status: "revision requested",
      });

      return updated;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error requesting revision");
    }
  }

  /**
   * Get shoutout by ID with access control
   */
  static async getShoutoutById(shoutoutId: string, userId: string) {
    try {
      const doc = await shoutoutService.getById(shoutoutId, false, {
        lean: true,
      });
      if (!doc) throw new ApiError(404, "Shoutout not found");

      // Get user's profile ID if they have one (for celebrity shoutout comparison)
      let userProfileId: string | null = null;
      try {
        const user = await userService.getById(userId, false, { lean: true });
        if (user && ShoutoutService.canReceiveShoutouts(user.role)) {
          if (user.role === UserRole.INFLUENCER) {
            const influencer = (await Influencer.findOne({ userId }).select("_id").lean()) as any;
            userProfileId = influencer ? String(influencer._id) : null;
          } else if (user.role === UserRole.VIDEOGRAPHER) {
            const videographer = (await Videographer.findOne({ userId }).select("_id").lean()) as any;
            userProfileId = videographer ? String(videographer._id) : null;
          } else if (user.role === UserRole.BRAND) {
            const brand = (await Brand.findOne({ userId }).select("_id").lean()) as any;
            userProfileId = brand ? String(brand._id) : null;
          }
        }
      } catch (err) {
        // User not found, continue
      }

      // Access control:
      // 1. Creator can view
      // 2. Target of celebrity shoutout can view (compare profile IDs)
      // 3. Any user can view general shoutouts
      const isCreator = String((doc as any).creatorId) === String(userId);
      const shoutoutForId = (doc as any).shoutoutForId;
      const isTarget = userProfileId && String(shoutoutForId) === String(userProfileId);
      const isGeneralShoutout = (doc as any).shoutoutType === "general";

      if (!isCreator && !isTarget && !isGeneralShoutout) {
        throw new ApiError(403, "You do not have permission to view this shoutout");
      }

      // Resolve shoutoutForId (profile ID) to actual user ID for chat purposes
      let shoutoutForUserId: string | null = null;
      if (shoutoutForId) {
        try {
          const targetUserType = (doc as any).targetUserType;
          if (targetUserType === UserRole.INFLUENCER) {
            const influencer = (await Influencer.findById(shoutoutForId).select("userId").lean()) as any;
            shoutoutForUserId = influencer?.userId ? String(influencer.userId) : null;
          } else if (targetUserType === UserRole.VIDEOGRAPHER) {
            const videographer = (await Videographer.findById(shoutoutForId).select("userId").lean()) as any;
            shoutoutForUserId = videographer?.userId ? String(videographer.userId) : null;
          } else if (targetUserType === UserRole.BRAND) {
            const brand = (await Brand.findById(shoutoutForId).select("userId").lean()) as any;
            shoutoutForUserId = brand?.userId ? String(brand.userId) : null;
          }
        } catch (err) {
          // If resolution fails, keep shoutoutForId as is
          shoutoutForUserId = null;
        }
      }

      // Resolve creatorId to actual user ID for chat (creator is always a regular user)
      // creatorId is already the userId, but include for consistency
      const creatorUserId = (doc as any).creatorId ? String((doc as any).creatorId) : null;

      // Return document with resolved user IDs for chat
      // - If you're the creator: use shoutoutForUserId (chat with assigned person)
      // - If you're the target: use creatorUserId (chat with person who created it)
      return {
        ...doc,
        shoutoutForUserId, // User ID of the target (for creator to chat with assignee)
        creatorUserId,     // User ID of the creator (for target to chat with creator)
      };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(404, "Shoutout not found");
    }
  }

  /**
   * Get my assigned shoutouts with role validation
   */
  static async getMyAssignedShoutouts(userId: string, query: any) {
    try {
      // Validate user can receive assigned shoutouts
      const user = await userService.getById(userId, false, { lean: true });
      if (!user) throw new ApiError(403, "Only influencers, videographers and brands allowed");
      if (!ShoutoutService.canReceiveShoutouts(user.role)) {
        throw new ApiError(403, "Only influencers, videographers and brands allowed");
      }

      // Get user's profile ID based on role (shoutoutForId is profile ID, not userId)
      let profileId: string | null = null;
      
      if (user.role === UserRole.INFLUENCER) {
        const influencer = (await Influencer.findOne({ userId }).select("_id").lean()) as any;
        profileId = influencer ? String(influencer._id) : null;
      } else if (user.role === UserRole.VIDEOGRAPHER) {
        const videographer = (await Videographer.findOne({ userId }).select("_id").lean()) as any;
        profileId = videographer ? String(videographer._id) : null;
      } else if (user.role === UserRole.BRAND) {
        const brand = (await Brand.findOne({ userId }).select("_id").lean()) as any;
        profileId = brand ? String(brand._id) : null;
      }

      // If no profile found, return empty result
      if (!profileId) {
        return {
          result: [],
          pagination: {
            totalItems: 0,
            totalPages: 0,
            currentPage: 1,
            itemsPerPage: 10,
          },
        };
      }

      // Get all shoutouts created for this user's profile
      // Exclude rejected shoutouts from acceptor's assignment list
      return await shoutoutService.getAll(
        {
          ...query,
          shoutoutForId: profileId,
          status: { $ne: "rejected" }, // Exclude rejected shoutouts
        },
        [
          {
            $lookup: {
              from: "users",
              localField: "creatorId",
              foreignField: "_id",
              as: "creator",
            },
          },
          {
            $unwind: {
              path: "$creator",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $addFields: {
              creatorAvatar: "$creator.avatar",
              creatorName: {
                $trim: {
                  input: {
                    $concat: [
                      safeStringExpression("$creator.firstName"),
                      " ",
                      safeStringExpression("$creator.lastName"),
                    ],
                  },
                },
              },
            },
          },
        ],
      );
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error fetching assigned shoutouts");
    }
  }

  /**
   * Get available general shoutouts for applicant with application status
   */
  static async getAvailableGeneralShoutouts(userId: string, query: any) {
    try {
      // Get user and validate
      const user = await userService.getById(userId, false, { lean: true });
      if (!user) throw new ApiError(404, "User not found");
      if (!ShoutoutService.canReceiveShoutouts(user.role)) {
        throw new ApiError(403, "Only influencers, videographers and brands can view available shoutouts");
      }

      // Get all general shoutouts matching user's role
      const result = await shoutoutService.getAll({
        shoutoutType: "general",
        targetUserType: user.role,
        status: { $nin: ["cancelled", "expired"] },
        ...query,
      });

      // Check if user already applied for each shoutout
      const data = (result as any).result || result;
      const shoutoutsWithApplicationStatus = await Promise.all(
        (Array.isArray(data) ? data : []).map(async (shoutout: any) => {
          try {
            const appResult = (await applicationService.getAll({
              shoutoutId: shoutout._id,
              applicantId: userId,
              pagination: "false",
            })) as any;
            const application = Array.isArray(appResult)
              ? appResult[0]
              : appResult?.result?.[0];
            return {
              ...shoutout,
              hasApplied: !!application,
              applicationStatus: application?.status || null,
            };
          } catch (err) {
            return {
              ...shoutout,
              hasApplied: false,
              applicationStatus: null,
            };
          }
        }),
      );

      return {
        ...result,
        result: shoutoutsWithApplicationStatus,
      };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error fetching available shoutouts");
    }
  }

  /**
   * Get all public shoutouts with application status for user
   */
  static async getAllPublicShoutouts(userId: string | null, query: any) {
    try {
      const baseQuery: any = {
        shoutoutType: "general",
        status: { $nin: ["cancelled", "expired"] },
      };

      // If user is authenticated and is videographer/influencer, show matching shoutouts
      if (userId) {
        try {
          const user = await userService.getById(userId, false, { lean: true });
          if (user && ShoutoutService.canReceiveShoutouts(user.role)) {
            baseQuery.targetUserType = user.role;
          }
        } catch (err) {
          // User not found, continue as guest
        }
      }

      // Apply additional filters from query params
      if (query.mode) baseQuery.mode = query.mode;
      if (query.targetUserType) baseQuery.targetUserType = query.targetUserType;

      // Get shoutouts
      const result = await shoutoutService.getAll({
        ...baseQuery,
        ...query,
      });

      // Add application status if user is logged in
      const data = (result as any).result || result;
      let resultData = data;
      if (userId) {
        resultData = await Promise.all(
          (Array.isArray(data) ? data : []).map(async (shoutout: any) => {
            try {
              const appResult = (await applicationService.getAll({
                shoutoutId: shoutout._id,
                applicantId: userId,
                pagination: "false",
              })) as any;
              const application = Array.isArray(appResult)
                ? appResult[0]
                : appResult?.result?.[0];
              return {
                ...shoutout,
                hasApplied: !!application,
                applicationStatus: application?.status || null,
              };
            } catch (err) {
              return {
                ...shoutout,
                hasApplied: false,
                applicationStatus: null,
              };
            }
          }),
        );
      }

      return {
        ...result,
        result: resultData,
      };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error fetching public shoutouts");
    }
  }

  /**
   * Get all applications for a shoutout with creator verification
   */
  static async getShoutoutApplications(creatorId: string, shoutoutId: string) {
    try {
      const doc = await shoutoutService.getById(shoutoutId, false, {
        lean: true,
      });
      if (!doc) {
        throw new ApiError(404, "Shoutout not found or you don't have permission");
      }

      const isCreator = String((doc as any).creatorId) === String(creatorId);
      
      // Get creator's profile ID if they have one (for celebrity shoutout comparison)
      let creatorProfileId: string | null = null;
      let isTarget = false;
      try {
        const user = await userService.getById(creatorId, false, { lean: true });
        if (user && ShoutoutService.canReceiveShoutouts(user.role)) {
          if (user.role === UserRole.INFLUENCER) {
            const influencer = (await Influencer.findOne({ userId: creatorId }).select("_id").lean()) as any;
            creatorProfileId = influencer ? String(influencer._id) : null;
          } else if (user.role === UserRole.VIDEOGRAPHER) {
            const videographer = (await Videographer.findOne({ userId: creatorId }).select("_id").lean()) as any;
            creatorProfileId = videographer ? String(videographer._id) : null;
          } else if (user.role === UserRole.BRAND) {
            const brand = (await Brand.findOne({ userId: creatorId }).select("_id").lean()) as any;
            creatorProfileId = brand ? String(brand._id) : null;
          }
          
          if (creatorProfileId) {
            const shoutoutForId = (doc as any).shoutoutForId;
            isTarget = Boolean(shoutoutForId && String(shoutoutForId) === String(creatorProfileId));
          }
        }
      } catch (err) {
        // User not found, continue
      }
      
      const isGeneralShoutout = (doc as any).shoutoutType === "general";

      if (!isCreator && !isTarget && !isGeneralShoutout) {
        throw new ApiError(404, "Shoutout not found or you don't have permission");
      }

      // Get all applications
      return await applicationService.getAll(
        {
          shoutoutId,
          pagination: "false",
        },
        [
          {
            $lookup: {
              from: "users",
              localField: "applicantId",
              foreignField: "_id",
              as: "applicant",
            },
          },
          {
            $unwind: {
              path: "$applicant",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $addFields: {
              applicantName: {
                $trim: {
                  input: {
                    $concat: [
                      safeStringExpression("$applicant.firstName"),
                      " ",
                      safeStringExpression("$applicant.lastName"),
                    ],
                  },
                },
              },
              applicantEmail: "$applicant.email",
              applicantMobile: "$applicant.mobile",
              applicantAvatar: "$applicant.avatar",
              applicantRoleLabel: "$applicant.role",
            },
          },
        ]
      );
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(500, "Error fetching applications");
    }
  }
}
