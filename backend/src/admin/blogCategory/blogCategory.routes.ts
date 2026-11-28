import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { BlogCategoryController } from "./blogCategory.controller";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post("/", asyncHandler(BlogCategoryController.createCategory))
  .get("/", asyncHandler(BlogCategoryController.getAllCategories))
  .get("/:id", asyncHandler(BlogCategoryController.getCategoryById))
  .put("/:id", asyncHandler(BlogCategoryController.updateCategoryById))
  .delete("/:id", asyncHandler(BlogCategoryController.deleteCategoryById));

export default router;
