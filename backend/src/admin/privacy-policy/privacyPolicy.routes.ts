import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  anyUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { PrivacyPolicyController } from "./privacyPolicy.controller";

const router = express.Router();
  
router.get("/", asyncHandler(PrivacyPolicyController.getAll))

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post(
    "/",
    anyUpload(),
    s3UploaderMiddleware("privacy-policy"),
    asyncHandler(PrivacyPolicyController.create)
  )
  .get("/:id", asyncHandler(PrivacyPolicyController.getById))
  .put(
    "/:id",
    anyUpload(),
    s3UploaderMiddleware("privacy-policy"),
    asyncHandler(PrivacyPolicyController.updateById)
  )
  .delete("/:id", asyncHandler(PrivacyPolicyController.deleteById));

export default router;
