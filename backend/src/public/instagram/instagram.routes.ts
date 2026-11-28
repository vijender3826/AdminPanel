import { Router } from "express";
import { InstagramController } from "./instagram.controller";
import { authenticateToken } from "../../middlewares/authMiddleware";

const router = Router();

/**
 * PUBLIC Routes - No authentication required
 */

/**
 * GET /api/instagram/webhook
 * Meta webhook verification challenge
 */
router.get("/webhook", InstagramController.verifyWebhook);

/**
 * POST /api/instagram/webhook
 * Receive Instagram DM webhook events
 */
router.post("/webhook", InstagramController.handleWebhook);

/**
 * PROTECTED Routes - Require authentication
 */

/**
 * POST /api/instagram/verification/request
 * Generate a verification key for the authenticated influencer
 */
router.post(
  "/verification/request",
  authenticateToken,
  InstagramController.requestVerification
);

router.get(
  "/verification/check",
  authenticateToken,
  InstagramController.checkVerificationStatus
);

/**
 * POST /api/instagram/sync
 * Sync Instagram stats for the authenticated user's influencer profile
 * Uses Instagram handle already set in the influencer's profile
 * Requires authentication
 */
router.post("/sync", authenticateToken, InstagramController.syncInstagramStats);

/**
 * POST /api/instagram/sync/:username
 * Sync Instagram stats by providing username directly
 * Useful when influencer hasn't added handle to their profile yet
 * Updates embedded Instagram stats in influencer profile
 * Requires authentication
 */
router.post("/sync/:username", authenticateToken, InstagramController.syncInstagramStatsByUsername);

/**
 * GET /api/instagram/stats
 * Get stored Instagram stats for the authenticated user's influencer profile
 * Influencer ID is derived from the authenticated user
 */
router.get("/stats", authenticateToken, InstagramController.getInstagramStats);

/**
 * POST /api/instagram/refresh
 * Refresh Instagram stats for the authenticated user's influencer profile
 * Forces fresh fetch from Instagram
 * Influencer ID is derived from the authenticated user
 */
router.post("/refresh", authenticateToken, InstagramController.refreshInstagramStats);

/**
 * GET /api/instagram/cache-stats
 * Get cache statistics (monitoring)
 */
router.get("/cache/stats", authenticateToken, InstagramController.getCacheStats);

/**
 * GET /api/instagram/:username
 * Fetch Instagram user data from public API
 * No auth required - public endpoint
 */
router.get("/:username", InstagramController.fetchUserData);

export default router;
