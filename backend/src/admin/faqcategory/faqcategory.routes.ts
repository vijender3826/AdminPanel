import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { FaqCategoryController } from "./faqcategory.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
const {
  createFaqCategory,
  getFaqCategoryById,
  getAllFaqCategorys,
  updateFaqCategoryById,
  deleteFaqCategoryById,
} = FaqCategoryController;

const router = express.Router();

router
  .post(
    "/",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(createFaqCategory)
  )
  .get(
    "/",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(getAllFaqCategorys)
  )
  .get(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(getFaqCategoryById)
  )
  .put(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(updateFaqCategoryById)
  )
  .delete(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(deleteFaqCategoryById)
  );

export default router;
