import { Router } from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { anyUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";
import {
  getAllNotifications,
  getNotificationStats,
  markNotificationRead,
} from "../../services/notification.service";
import { NotificationAdminController } from "./notification.admin.controller";

const router = Router();

router.use(authenticateToken);

router.get("/", asyncHandler(getAllNotifications));
router.get("/stats", asyncHandler(getNotificationStats));
router.patch("/read", asyncHandler(markNotificationRead));

/* ----------- ADMIN: custom notifications (all users / a role / chosen users, optional image) ----------- */
const adminOnly = authorize(AdminRole.ADMIN, AdminRole.SUB_ADMIN, AdminRole.SUPPORT_ADMIN);
router.post(
  "/admin/send",
  adminOnly,
  anyUpload(),
  s3UploaderMiddleware("notifications"),
  asyncHandler(NotificationAdminController.send),
);
router.get("/admin/broadcasts", adminOnly, asyncHandler(NotificationAdminController.history));

export default router;
