import { Router } from "express";
import {
  getAllBlogs,
  getFeaturedBlog,
  getAllBlogsAdmin,
  getBlogById,
  getBlogBySlug,
  createBlog,
  updateBlog,
  deleteBlog,
  toggleBlogStatus,
  toggleBlogFeature,
} from "./webBlog.controller";
import { dynamicUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";
import { WebBlog } from "../../modals/webBlog.model";

const router = Router();

// Admin routes
router.get("/all", getAllBlogsAdmin);
router.get("/slug/:slug", getBlogBySlug);
router.post(
  "/create",
  dynamicUpload([{ name: "imageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/blogs"),
  mediaUrlMiddleware(WebBlog, [{ key: "imageUrl", type: "single" }]),
  createBlog
);
router.get("/:id", getBlogById);
router.put(
  "/:id",
  dynamicUpload([{ name: "imageUrl", maxCount: 1 }]),
  s3UploaderMiddleware("web-cms/blogs"),
  mediaUrlMiddleware(WebBlog, [{ key: "imageUrl", type: "single", useExtractOnUpdate: true }]),
  updateBlog
);
router.delete("/:id", deleteBlog);
router.patch("/:id/toggle-status", toggleBlogStatus);
router.patch("/:id/toggle-feature", toggleBlogFeature);

export default router;
