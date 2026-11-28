import { Router } from "express";
import {
  getFounder,
  getAllFoundersAdmin,
  getFounderById,
  createFounder,
  updateFounder,
  deleteFounder,
  toggleFounderStatus,
} from "./webFounder.controller";
import { dynamicUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";
import { WebFounder } from "../../modals/webFounder.model";

const router = Router();

// Admin routes
router.get("/all", getAllFoundersAdmin);
router.post(
  "/create",
  dynamicUpload([{ name: "imageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/founders"),
  mediaUrlMiddleware(WebFounder, [{ key: "imageUrl", type: "single" }]),
  createFounder
);
router.get("/:id", getFounderById);
router.put(
  "/:id",
  dynamicUpload([{ name: "imageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/founders"),
  mediaUrlMiddleware(WebFounder, [{ key: "imageUrl", type: "single", useExtractOnUpdate: true }]),
  updateFounder
);
router.delete("/:id", deleteFounder);
router.patch("/:id/toggle-status", toggleFounderStatus);

export default router;
