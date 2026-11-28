import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { CampaignCategoryController } from "./campaignCategory.controller";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post("/", asyncHandler(CampaignCategoryController.createCategory))
  .get("/", asyncHandler(CampaignCategoryController.getAllCategories))
  .get("/:id", asyncHandler(CampaignCategoryController.getCategoryById))
  .put("/:id", asyncHandler(CampaignCategoryController.updateCategoryById))
  .delete("/:id", asyncHandler(CampaignCategoryController.deleteCategoryById));

export default router;
