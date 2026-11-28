import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken } from "../../middlewares/authMiddleware";
import { ReferralController } from "./referral.controller";

const router = express.Router();

router.use(authenticateToken);

router
  .get("/code", asyncHandler(ReferralController.myCode))
  .post("/apply", asyncHandler(ReferralController.applyCode))
  .get("/history", asyncHandler(ReferralController.history));

export default router;
