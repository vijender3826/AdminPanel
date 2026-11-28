import express from "express";
import { FaqController } from "./faq.controller";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
const { createFaq, getFaqById, getAllFaqs, updateFaqById, deleteFaqById } =
  FaqController;

const router = express.Router();

router
  .post(
    "/",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(createFaq)
  )
  .get(
    "/",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(getAllFaqs)
  )
  .get(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(getFaqById)
  )
  .put(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(updateFaqById)
  )
  .delete(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(deleteFaqById)
  );

export default router;
