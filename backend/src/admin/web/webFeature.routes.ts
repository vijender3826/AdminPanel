import { Router } from "express";
import {
  getAllFeatures,
  getAllFeaturesAdmin,
  getFeatureById,
  createFeature,
  updateFeature,
  deleteFeature,
  toggleFeatureStatus,
} from "./webFeature.controller";
import { dynamicUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";
import { WebFeature } from "../../modals/webFeature.model";

const router = Router();

// Admin routes
router.get("/all", getAllFeaturesAdmin);
router.post(
  "/create",
  dynamicUpload([{ name: "phoneImageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/features"),
  mediaUrlMiddleware(WebFeature, [{ key: "phoneImageUrl", type: "single" }]),
  createFeature
);
router.get("/:id", getFeatureById);
router.put(
  "/:id",
  dynamicUpload([{ name: "phoneImageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/features"),
  mediaUrlMiddleware(WebFeature, [{ key: "phoneImageUrl", type: "single", useExtractOnUpdate: true }]),
  updateFeature
);
router.delete("/:id", deleteFeature);
router.patch("/:id/toggle-status", toggleFeatureStatus);

export default router;
