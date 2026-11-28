import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  anyUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { RefundPolicyController } from "./refundPolicy.controller";

const router = express.Router();

router.get("/", asyncHandler(RefundPolicyController.getAll))
router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post(
    "/",
    anyUpload(),
    s3UploaderMiddleware("refund-policy"),
    asyncHandler(RefundPolicyController.create)
  )
 
  .get("/:id", asyncHandler(RefundPolicyController.getById))
  .put(
    "/:id",
    anyUpload(),
    s3UploaderMiddleware("refund-policy"),
    asyncHandler(RefundPolicyController.updateById)
  )
  .delete("/:id", asyncHandler(RefundPolicyController.deleteById));

export default router;
