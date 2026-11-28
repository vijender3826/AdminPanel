import { Router } from "express";
import {
  getAllReviews,
  getAllReviewsAdmin,
  getReviewById,
  createReview,
  updateReview,
  deleteReview,
  toggleReviewStatus,
} from "./webReview.controller";
import { dynamicUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";
import { WebReview } from "../../modals/webReview.model";

const router = Router();

// Admin routes
router.get("/all", getAllReviewsAdmin);
router.post(
  "/create",
  dynamicUpload([{ name: "imageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/reviews"),
  mediaUrlMiddleware(WebReview, [{ key: "imageUrl", type: "single" }]),
  createReview
);
router.get("/:id", getReviewById);
router.put(
  "/:id",
  dynamicUpload([{ name: "imageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/reviews"),
  mediaUrlMiddleware(WebReview, [{ key: "imageUrl", type: "single", useExtractOnUpdate: true }]),
  updateReview
);
router.delete("/:id", deleteReview);
router.patch("/:id/toggle-status", toggleReviewStatus);

export default router;
