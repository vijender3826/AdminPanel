import express from "express";
import { FaqController } from "../../admin/faq/faq.controller";
import { asyncHandler } from "../../utils/asyncHandler";

const { getAllFaqs } = FaqController;

const router = express.Router();

/**
 * PUBLIC FAQ ROUTES
 * These routes are PUBLIC - NO AUTHENTICATION REQUIRED
 * Users specify their role via query parameter: ?usertype=brand|influencer|videographer|user|all
 * 
 * Examples:
 * - GET /faq?usertype=all          → Get all public FAQs
 * - GET /faq?usertype=brand        → Get FAQs for brands
 * - GET /faq?usertype=influencer   → Get FAQs for influencers
 * - GET /faq?usertype=videographer → Get FAQs for videographers
 * - GET /faq?usertype=user         → Get FAQs for regular users
 */

// GET all FAQs (public - NO AUTH needed, uses query parameter for filtering)
router.get(
  "/",
  asyncHandler(getAllFaqs)
);

export default router;
