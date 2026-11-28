import { Router } from "express";
import { getDashboardStats } from "./dashboard.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";

const router = Router();

// Only ADMIN level should access dashboard
router.get(
  "/",
  authenticateToken,
  authorize(
    AdminRole.ADMIN,
    AdminRole.SUPER_ADMIN,
    AdminRole.SUB_ADMIN,
    AdminRole.SUPPORT_ADMIN
  ),
  getDashboardStats
);

export default router;
