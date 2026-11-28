import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { PlatformPricingController } from "./platformPricing.controller";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .get("/platform-pricing", asyncHandler(PlatformPricingController.getSettings))
  .put("/platform-pricing", asyncHandler(PlatformPricingController.updateSettings));

export default router;
