import express from "express";
import { CampaignCategoryController } from "../../admin/campaign/campaignCategory.controller";
import { asyncHandler } from "../../utils/asyncHandler";

const { getAllCategories, getCategoryById } = CampaignCategoryController;

const router = express.Router();

/**
 * PUBLIC CAMPAIGN CATEGORY ROUTES
 * These routes are PUBLIC - NO AUTHENTICATION REQUIRED
 * Users can fetch campaign categories and filter by userType if needed
 * 
 * Examples:
 * - GET /campaign-categories              → Get all campaign categories
 * - GET /campaign-categories?userType=brand     → Get categories for brands
 * - GET /campaign-categories/:id         → Get specific campaign category by ID
 */

// GET all campaign categories (public - NO AUTH needed)
router.get("/", asyncHandler(getAllCategories));

// GET campaign category by ID (public - NO AUTH needed)
router.get("/:id", asyncHandler(getCategoryById));

export default router;
