import express from "express";
import { Blog } from "../../modals/blog.model";
import { BlogController } from "./blog.controller";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post(
    "/",
    dynamicUpload([{ name: "featureImage", maxCount: 1 }]),
    s3UploaderMiddleware("banners"),
    asyncHandler(
      mediaUrlMiddleware(Blog, [{ key: "featureImage", type: "single" }])
    ),
    asyncHandler(BlogController.createBlog)
  )
  .get("/", asyncHandler(BlogController.getAllBlogs))
  .get("/:id", asyncHandler(BlogController.getBlogById))
  .put(
    "/:id",
    dynamicUpload([{ name: "featureImage", maxCount: 1 }]),
    s3UploaderMiddleware("banners"),
    asyncHandler(
      mediaUrlMiddleware(Blog, [
        { key: "featureImage", type: "single", useExtractOnUpdate: true },
      ])
    ),
    asyncHandler(BlogController.updateBlogById)
  )
  .delete("/:id", asyncHandler(BlogController.deleteBlogById));

export default router;
