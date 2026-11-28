import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { BannerController } from "./banner.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { Banner } from "../../modals/banner.model";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";

const router = express.Router();
  
router.get("/", asyncHandler(BannerController.getAllBanners))

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post(
    "/",
    dynamicUpload([{ name: "image", maxCount: 1 }]),
    s3UploaderMiddleware("banners"),
    asyncHandler(
      mediaUrlMiddleware(Banner, [{ key: "image", type: "single" }])
    ),
    asyncHandler(BannerController.createBanner)
  )
  .get("/:id", asyncHandler(BannerController.getBannerById))
  .put(
    "/:id",
    dynamicUpload([{ name: "image", maxCount: 1 }]),
    s3UploaderMiddleware("banners"),
    asyncHandler(
      mediaUrlMiddleware(Banner, [
        { key: "image", type: "single", useExtractOnUpdate: true },
      ])
    ),
    asyncHandler(BannerController.updateBannerById)
  )
  .delete("/:id", asyncHandler(BannerController.deleteBannerById));

export default router;
