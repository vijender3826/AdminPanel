import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { VideoCategoryController } from "./videoCategory.controller";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post("/", asyncHandler(VideoCategoryController.createCategory))
  .get("/", asyncHandler(VideoCategoryController.getAllCategories))
  .get("/:id", asyncHandler(VideoCategoryController.getCategoryById))
  .put("/:id", asyncHandler(VideoCategoryController.updateCategoryById))
  .delete("/:id", asyncHandler(VideoCategoryController.deleteCategoryById));

export default router;
