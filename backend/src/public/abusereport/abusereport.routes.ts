import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AbuseReportController } from "./abusereport.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";

const {
  createAbuseReport,
  getAllAbuseReports,
  getAbuseReportById,
  updateAbuseReportById,
  deleteAbuseReportById,
} = AbuseReportController;

const router = express.Router();

router
  .post(
    "/",
    authenticateToken,
    authorize("user"),
    asyncHandler(createAbuseReport)
  )
  .get(
    "/",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(getAllAbuseReports)
  )
  .get(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(getAbuseReportById)
  )
  .put(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(updateAbuseReportById)
  )
  .delete(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(deleteAbuseReportById)
  );

export default router;
