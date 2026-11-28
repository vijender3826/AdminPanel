import express from "express";
import { SeoController } from "./seo.controller";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { dynamicUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";
import { SeoMeta } from "../../modals/seo.model";

const router = express.Router();
router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .get("/", asyncHandler(SeoController.getAllSeo))
  .post(
    "/",
    dynamicUpload([{ name: "favicon", maxCount: 1 }]),
    s3UploaderMiddleware("seo"),
    mediaUrlMiddleware(SeoMeta, [{ key: "favicon", type: "single", useExtractOnUpdate: true }]),
    asyncHandler(SeoController.createSeo),
  )
  .get("/:id", asyncHandler(SeoController.getSeoById))
  .put(
    "/:id",
    dynamicUpload([{ name: "favicon", maxCount: 1 }]),
    s3UploaderMiddleware("seo"),
    mediaUrlMiddleware(SeoMeta, [{ key: "favicon", type: "single", useExtractOnUpdate: true }]),
    asyncHandler(SeoController.updateSeoById),
  )
  .delete("/:id", asyncHandler(SeoController.deleteSeoById));

export default router;
