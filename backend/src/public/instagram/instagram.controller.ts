import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import Influencer from "../../modals/influencer.model";
import { InstagramService } from "../../services/instagram.service";

export class InstagramController {
  /**
   * GET /api/instagram/:username
   * Fetch Instagram user data from public API
   * Accessible to public (no auth required)
   */
  static async fetchUserData(req: Request, res: Response, next: NextFunction) {
    try {
      const { username } = req.params;

      if (!username || typeof username !== "string") {
        return res
          .status(400)
          .json(new ApiError(400, "Username is required and must be a string"));
      }

      // Validate username format (Instagram handles are alphanumeric with dots, underscores)
      const usernameRegex = /^[a-zA-Z0-9._]{1,30}$/;
      if (!usernameRegex.test(username)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid Instagram username format"));
      }

      // Fetch data from Instagram
      const instagramData = await InstagramService.getUserData(username);

      const linkedInfluencer =
        await InstagramService.findInfluencerByInstagramUsername(username);

      const responseData = {
        ...instagramData,
        isInstagramVerified:
          linkedInfluencer?.platforms?.instagram?.isInstagramVerified ?? false,
        verificationLinked: !!linkedInfluencer,
      };

      console.log(`Fetched Instagram data for ${username}:`, responseData);
      const message = linkedInfluencer
        ? "Instagram user data fetched successfully"
        : "Instagram user data fetched successfully, but no linked influencer profile was found";
      return res.status(200).json(new ApiResponse(200, responseData, message));
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to fetch Instagram data";

      // Determine appropriate status code based on error type
      if (message.includes("not found") || message.includes("404")) {
        return res
          .status(404)
          .json(new ApiError(404, "Instagram user not found"));
      }
      if (message.includes("blocked") || message.includes("429")) {
        return res
          .status(429)
          .json(
            new ApiError(
              429,
              "Instagram API rate limited. Please try again later",
            ),
          );
      }
      if (message.includes("timeout")) {
        return res
          .status(504)
          .json(new ApiError(504, "Instagram API request timeout"));
      }
      if (message.startsWith("Couldn't read")) {
        return res.status(422).json(new ApiError(422, message));
      }

      return res.status(500).json(new ApiError(500, message));
    }
  }

  /**
   * POST /api/instagram/sync
   * Fetch and store Instagram stats directly in influencer profile
   * Gets influencer from user ID in JWT token
   * Requires authentication
   */
  static async syncInstagramStats(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Get influencer by userId
      const influencer = await Influencer.findOne({ userId });
      if (!influencer) {
        return res
          .status(404)
          .json(
            new ApiError(404, "Influencer profile not found for this user"),
          );
      }

      const influencerId = influencer._id;

      // Get Instagram handle/username from influencer profile
      const instaHandle = influencer.platforms?.instagram?.handle;
      if (!instaHandle) {
        return res
          .status(400)
          .json(
            new ApiError(
              400,
              "Instagram handle not set in influencer profile. Please add it first.",
            ),
          );
      }

      // Fetch Instagram data (profile stats + latest posts in parallel)
      const [instagramData, recentMediaUpdate] = await Promise.all([
        InstagramService.getUserData(instaHandle),
        InstagramService.buildRecentMediaUpdate(instaHandle),
      ]);

      console.log(`[Instagram Sync] Fetched data for ${instaHandle}:`, {
        username: instagramData.username,
        followers: instagramData.followers,
      });

      // Update influencer with Instagram stats directly
      const updated = await Influencer.findByIdAndUpdate(
        influencerId,
        {
          $set: {
            ...recentMediaUpdate,
            "platforms.instagram.username": instagramData.username,
            "platforms.instagram.fullName": instagramData.fullName,
            "platforms.instagram.profileBio": instagramData.bio,
            "platforms.instagram.followers": instagramData.followers,
            "platforms.instagram.following": instagramData.following,
            "platforms.instagram.posts": instagramData.posts,
            "platforms.instagram.profilePic": instagramData.profilePic,
            "platforms.instagram.isPrivate": instagramData.isPrivate,
            "platforms.instagram.isVerified": instagramData.isVerified,
            "platforms.instagram.source": "api",
            "platforms.instagram.lastFetchedAt": new Date(),
          },
        },
        { new: true },
      );

      console.log(`[Instagram Sync] Updated influencer with stats:`, {
        influencerId: influencerId.toString(),
        followers: updated?.platforms?.instagram?.followers,
      });

      // Return just the Instagram stats
      const statsData = updated?.platforms?.instagram || {};

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            statsData,
            "Instagram stats synced successfully",
          ),
        );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to sync Instagram stats";

      if (message.includes("not found")) {
        return res
          .status(404)
          .json(new ApiError(404, "Instagram user not found"));
      }
      if (message.includes("429")) {
        return res
          .status(429)
          .json(new ApiError(429, "Too many requests. Please try again later"));
      }

      next(error);
    }
  }

  /**
   * POST /api/instagram/verification/request
   * Generate a verification key for the authenticated influencer
   */
  static async requestVerification(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const verification = await InstagramService.requestVerificationKeyForUser(
        String(userId),
      );

      if (!verification?.influencer) {
        return res
          .status(404)
          .json(
            new ApiError(404, "Influencer profile not found for this user"),
          );
      }

      const instagram = verification.influencer.platforms?.instagram;
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            isInstagramVerified: instagram?.isInstagramVerified ?? false,
            verifyKey: verification.verifyKey,
            verifyKeyExpiresAt: verification.expiresAt,
            verificationLinked: true,
            handle: instagram?.handle ?? instagram?.username ?? null,
            reusedExistingKey: verification.reusedExistingKey,
            alreadyVerified: verification.alreadyVerified,
          },
          verification.alreadyVerified
            ? "Instagram is already verified"
            : "Instagram verification key generated successfully",
        ),
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to request Instagram verification";

      if (message.includes("handle not set")) {
        return res.status(400).json(new ApiError(400, message));
      }

      next(error);
    }
  }

  static async checkVerificationStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const verification = await InstagramService.requestVerificationKeyForUser(
        String(userId),
      );

      if (!verification?.influencer) {
        return res
          .status(404)
          .json(
            new ApiError(404, "Influencer profile not found for this user"),
          );
      }

      const instagram = verification.influencer.platforms?.instagram;
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            isInstagramVerified: instagram?.isInstagramVerified ?? false,
            handle: instagram?.handle ?? instagram?.username ?? null,
          },
          instagram?.isInstagramVerified
            ? "Instagram is verified"
            : "Instagram is not verified yet. Please complete the verification process.",
        ),
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to request Instagram verification";

      if (message.includes("handle not set")) {
        return res.status(400).json(new ApiError(400, message));
      }

      next(error);
    }
  }

  /**
   * POST /api/instagram/sync/:username
   * Sync Instagram stats using provided username directly
   * Useful when influencer hasn't added handle to their profile
   * Creates or updates stats and optionally stores handle in profile
   * Requires authentication
   */
  static async syncInstagramStatsByUsername(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { username } = req.params;
      const userId = (req as any).user?._id;

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      if (!username || typeof username !== "string") {
        return res
          .status(400)
          .json(new ApiError(400, "Username is required and must be a string"));
      }

      // Validate username format (Instagram handles are alphanumeric with dots, underscores)
      const usernameRegex = /^[a-zA-Z0-9._]{1,30}$/;
      if (!usernameRegex.test(username)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid Instagram username format"));
      }

      // Get influencer by userId
      const influencer = await Influencer.findOne({ userId });
      if (!influencer) {
        return res
          .status(404)
          .json(
            new ApiError(404, "Influencer profile not found for this user"),
          );
      }

      const influencerId = influencer._id;

      // Fetch Instagram data using provided username (stats + latest posts)
      const [instagramData, recentMediaUpdate] = await Promise.all([
        InstagramService.getUserData(username),
        InstagramService.buildRecentMediaUpdate(username),
      ]);

      // Update influencer with Instagram stats directly
      const updated = await Influencer.findByIdAndUpdate(
        influencerId,
        {
          $set: {
            ...recentMediaUpdate,
            "platforms.instagram.handle": instagramData.username, // Auto-set handle
            "platforms.instagram.username": instagramData.username,
            "platforms.instagram.fullName": instagramData.fullName,
            "platforms.instagram.profileBio": instagramData.bio,
            "platforms.instagram.followers": instagramData.followers,
            "platforms.instagram.following": instagramData.following,
            "platforms.instagram.posts": instagramData.posts,
            "platforms.instagram.profilePic": instagramData.profilePic,
            "platforms.instagram.isPrivate": instagramData.isPrivate,
            "platforms.instagram.isVerified": instagramData.isVerified,
            "platforms.instagram.source": "api",
            "platforms.instagram.lastFetchedAt": new Date(),
          },
        },
        { new: true },
      );

      // Return just the Instagram stats
      const statsData = updated?.platforms?.instagram || {};

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            statsData,
            "Instagram stats synced successfully from username",
          ),
        );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to sync Instagram stats";

      if (message.includes("not found")) {
        return res
          .status(404)
          .json(new ApiError(404, "Instagram user not found"));
      }
      if (message.includes("429")) {
        return res
          .status(429)
          .json(new ApiError(429, "Too many requests. Please try again later"));
      }

      next(error);
    }
  }

  /**
   * GET /api/instagram/stats
   * Get Instagram stats for the authenticated user's influencer
   * Requires authentication
   */
  static async getInstagramStats(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Get influencer by userId
      const influencer = await Influencer.findOne({ userId });
      if (!influencer) {
        return res
          .status(404)
          .json(
            new ApiError(404, "Influencer profile not found for this user"),
          );
      }

      // Get embedded Instagram stats
      const stats = influencer.platforms?.instagram;

      if (!stats || !stats.username) {
        return res
          .status(404)
          .json(
            new ApiError(404, "No Instagram stats found. Please sync first."),
          );
      }

      return res
        .status(200)
        .json(
          new ApiResponse(200, stats, "Instagram stats fetched successfully"),
        );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/instagram/refresh
   * Refresh/update Instagram stats for the authenticated user's influencer
   * Fetches latest data from Instagram
   * Requires authentication
   */
  static async refreshInstagramStats(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = (req as any).user?._id;

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Get influencer by userId
      const influencer = await Influencer.findOne({ userId });
      if (!influencer) {
        return res
          .status(404)
          .json(
            new ApiError(404, "Influencer profile not found for this user"),
          );
      }

      const influencerId = influencer._id;

      // Get Instagram handle
      const instaHandle = influencer.platforms?.instagram?.handle;
      if (!instaHandle) {
        return res
          .status(400)
          .json(
            new ApiError(400, "Instagram handle not set in influencer profile"),
          );
      }

      // Clear cache for this user to force fresh fetch
      InstagramService.clearCache(instaHandle);

      // Fetch fresh data (profile stats + latest posts in parallel)
      const [instagramData, recentMediaUpdate] = await Promise.all([
        InstagramService.getUserData(instaHandle),
        InstagramService.buildRecentMediaUpdate(instaHandle),
      ]);

      // Update influencer with refreshed Instagram stats
      const updated = await Influencer.findByIdAndUpdate(
        influencerId,
        {
          $set: {
            ...recentMediaUpdate,
            "platforms.instagram.username": instagramData.username,
            "platforms.instagram.fullName": instagramData.fullName,
            "platforms.instagram.profileBio": instagramData.bio,
            "platforms.instagram.followers": instagramData.followers,
            "platforms.instagram.following": instagramData.following,
            "platforms.instagram.posts": instagramData.posts,
            "platforms.instagram.profilePic": instagramData.profilePic,
            "platforms.instagram.isPrivate": instagramData.isPrivate,
            "platforms.instagram.isVerified": instagramData.isVerified,
            "platforms.instagram.source": "api",
            "platforms.instagram.lastFetchedAt": new Date(),
          },
        },
        { new: true },
      );

      // Return updated stats
      const statsData = updated?.platforms?.instagram || {};

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            statsData,
            "Instagram stats refreshed successfully",
          ),
        );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to refresh Instagram stats";

      if (message.includes("not found")) {
        return res
          .status(404)
          .json(new ApiError(404, "Instagram user not found"));
      }
      if (message.includes("429")) {
        return res
          .status(429)
          .json(new ApiError(429, "Rate limited. Please try again later"));
      }

      next(error);
    }
  }

  /**
   * GET /api/instagram/cache-stats
   * Get cache statistics (for monitoring)
   * Requires authentication
   */
  static async getCacheStats(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const stats = InstagramService.getCacheStats();

      return res
        .status(200)
        .json(
          new ApiResponse(200, stats, "Cache statistics fetched successfully"),
        );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/instagram/webhook
   * Public webhook health check and Meta verification challenge
   */
  static async verifyWebhook(req: Request, res: Response) {
    const hasVerificationParams = [
      "hub.mode",
      "hub.verify_token",
      "hub.challenge",
    ].some((key) => req.query[key] !== undefined);

    // Keep the callback URL publicly reachable without weakening Meta's
    // verification-token check when Meta sends a verification request.
    if (!hasVerificationParams) {
      return res.status(200).json({
        success: true,
        message: "Instagram webhook endpoint is active",
      });
    }

    const challenge = InstagramService.verifyWebhookChallenge(
      req.query as Record<string, any>,
    );

    if (challenge !== null) {
      console.log("✅ Instagram webhook verified");
      return res.status(200).send(challenge);
    }

    return res.sendStatus(403);
  }

  /**
   * POST /api/instagram/webhook
   * Receives Instagram DM webhook events and updates verification state
   */
  static async handleWebhook(req: Request, res: Response) {
    try {
      console.log("\n================ NEW WEBHOOK EVENT ================\n");
      console.log("📦 FULL BODY:");
      console.dir(req.body, { depth: null });

      const result = await InstagramService.processWebhookPayload(req.body);

      console.log("🔎 WEBHOOK RESULT:", result);
      console.log("\n==================================================\n");

      return res.sendStatus(200);
    } catch (error) {
      console.error("🔥 ERROR IN WEBHOOK:", error);
      return res.sendStatus(500);
    }
  }
}
