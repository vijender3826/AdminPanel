import { Router } from "express";
import {
  getAboutUsContent,
  getAllAboutUsAdmin,
  getAboutUsById,
  createAboutUs,
  updateAboutUs,
  deleteAboutUs,
  toggleAboutUsStatus,
} from "./webAboutus.controller";
import { dynamicUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";
import { WebAboutus } from "../../modals/webAboutus.model";

const router = Router();

// Admin routes
router.get("/all", getAllAboutUsAdmin);
router.post(
  "/create",
  dynamicUpload([{ name: "mainImageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/about-us"),
  mediaUrlMiddleware(WebAboutus, [{ key: "mainImageUrl", type: "single" }]),
  createAboutUs
);
router.get("/:id", getAboutUsById);
router.put(
  "/:id",
  dynamicUpload([{ name: "mainImageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/about-us"),
  mediaUrlMiddleware(WebAboutus, [{ key: "mainImageUrl", type: "single", useExtractOnUpdate: true }]),
  updateAboutUs
);
router.delete("/:id", deleteAboutUs);
router.patch("/:id/toggle-status", toggleAboutUsStatus);

export default router;
