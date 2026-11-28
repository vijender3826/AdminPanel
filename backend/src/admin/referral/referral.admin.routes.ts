import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { ReferralAdminController } from "./referral.admin.controller";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .get("/codes", asyncHandler(ReferralAdminController.listCodes))
  .get("/events", asyncHandler(ReferralAdminController.listEvents))
  .get("/wallet/settings", asyncHandler(ReferralAdminController.getWalletSettings))
  .put("/wallet/settings", asyncHandler(ReferralAdminController.updateWalletSettings));

export default router;
