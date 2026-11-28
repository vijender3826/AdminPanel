import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { CampaignController } from "./campaign.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { anyUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

// Commission settings routes
router.get("/settings/commission", asyncHandler(CampaignController.getCommissionSettings));
router.put("/settings/commission", asyncHandler(CampaignController.updateCommissionSettings));

// Named static routes first
router.get("/overview", asyncHandler(CampaignController.overview));
router.get("/overview/export", asyncHandler(CampaignController.exportOverview));
router.get("/shipments", asyncHandler(CampaignController.listShipments));

// Assignment routes (most specific routes first!)
router.get("/assignments/all", asyncHandler(CampaignController.listAssignments));
router.get("/assignments/all/:id", asyncHandler(CampaignController.getAssignment));
router.post("/assignments", asyncHandler(CampaignController.createAssignment));
router.put("/assignments/all/:id", asyncHandler(CampaignController.updateAssignment));
router.delete("/assignments/all/:id", asyncHandler(CampaignController.deleteAssignment));

// Status update route (more specific - must come before /:id)
router.put("/:id/status", asyncHandler(CampaignController.updateCampaignStatus));

// Metrics route
router.post("/:id/metrics", asyncHandler(CampaignController.addMetrics));

// List campaigns by status
router.get("/status/:status", asyncHandler(CampaignController.listCampaigns));

// Generic CRUD routes (least specific - must come last)
router.post("/", anyUpload(), s3UploaderMiddleware('campaigns'), asyncHandler(CampaignController.createCampaign));
router.get("/", asyncHandler(CampaignController.listCampaigns));
router.get("/:id", asyncHandler(CampaignController.getCampaign));
router.put("/:id", asyncHandler(CampaignController.updateCampaign));
router.delete("/:id", asyncHandler(CampaignController.deleteCampaign));

export default router;
