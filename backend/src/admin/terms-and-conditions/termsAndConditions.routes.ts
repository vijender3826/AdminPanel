import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  anyUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { TermsAndConditionsController } from "./termsAndConditions.controller";

const router = express.Router();

router.get("/", asyncHandler(TermsAndConditionsController.getAll))

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post(
    "/",
    anyUpload(),
    s3UploaderMiddleware("terms-and-conditions"),
    asyncHandler(TermsAndConditionsController.create)
  )
  
  .get("/:id", asyncHandler(TermsAndConditionsController.getById))
  .put(
    "/:id",
    anyUpload(),
    s3UploaderMiddleware("terms-and-conditions"),
    asyncHandler(TermsAndConditionsController.updateById)
  )
  .delete("/:id", asyncHandler(TermsAndConditionsController.deleteById));

export default router;
