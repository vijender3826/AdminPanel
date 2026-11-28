import { Router } from "express";
import { authenticateToken } from "../../middlewares/authMiddleware";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  getAllNotifications,
  getNotificationStats,
  markNotificationRead,
} from "../../services/notification.service";

const router = Router();

router.use(authenticateToken);

router.get("/", asyncHandler(getAllNotifications));
router.get("/stats", asyncHandler(getNotificationStats));
router.patch("/read", asyncHandler(markNotificationRead));

export default router;
