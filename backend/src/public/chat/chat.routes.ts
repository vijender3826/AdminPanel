import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AdminRole } from "../../modals/admin.model";
import {
  authenticateToken,
  authorize,
} from "../../middlewares/authMiddleware";
import {
  anyUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { ChatController } from "./chat.controller";

const router = express.Router();

router.get(
  "/admin/conversations",
  authenticateToken,
  authorize(
    AdminRole.ADMIN,
    AdminRole.SUB_ADMIN,
    AdminRole.SUPPORT_ADMIN,
    AdminRole.SUPER_ADMIN
  ),
  asyncHandler(ChatController.adminConversationList)
);

router.get(
  "/admin/conversations/:userIdA/:userIdB/messages",
  authenticateToken,
  authorize(
    AdminRole.ADMIN,
    AdminRole.SUB_ADMIN,
    AdminRole.SUPPORT_ADMIN,
    AdminRole.SUPER_ADMIN
  ),
  asyncHandler(ChatController.adminConversationMessages)
);

router.post(
  "/upload",
  authenticateToken,
  anyUpload(),
  s3UploaderMiddleware("chat"),
  asyncHandler(ChatController.uploadAttachment),
);

export default router;
