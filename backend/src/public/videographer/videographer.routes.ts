import { Router } from "express";
import { VideographerController } from "./videographer.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  authenticateToken,
  authenticateTokenOptional,
  authorize,
} from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { dynamicUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";

const router = Router();

// Public browse
router.get(
  "/public",
  authenticateTokenOptional,
  asyncHandler(VideographerController.listPublic)
);
router.get(
  "/public/:id",
  authenticateTokenOptional,
  asyncHandler(VideographerController.getPublicById)
);
router.post(
  "/public/:id/unlock",
  authenticateToken,
  asyncHandler(VideographerController.unlockPublicProfile)
);

// Protected routes
router.use(authenticateToken);

router.post("/apply", asyncHandler(VideographerController.apply));
router.get(
  "/applications",
  asyncHandler(VideographerController.getMyApplication)
);
router.put("/applications", asyncHandler(VideographerController.updateSelf));
router.delete("/applications", asyncHandler(VideographerController.removeSelf));

router.get("/dashboard", asyncHandler(VideographerController.dashboard));

// Campaign participation
router.get(
  "/campaigns/discover",
  asyncHandler(VideographerController.discoverCampaigns)
);
router.get(
  "/campaigns/owned",
  asyncHandler(VideographerController.listOwnedCampaigns)
);
router.post("/campaigns", asyncHandler(VideographerController.createCampaign));
router.put(
  "/campaigns/:id",
  asyncHandler(VideographerController.updateOwnedCampaign)
);
router.delete(
  "/campaigns/:id",
  asyncHandler(VideographerController.deleteOwnedCampaign)
);
router.post(
  "/campaigns/:id/apply",
  asyncHandler(VideographerController.applyToCampaign)
);

router.post(
  "/assignments/:id/accept",
  asyncHandler(VideographerController.acceptInvite)
);
router.post(
  "/assignments/:id/decline",
  asyncHandler(VideographerController.declineInvite)
);
router.put(
  "/assignments/:id/submit",
  asyncHandler(VideographerController.submitDeliverables)
);
router.put(
  "/assignments/:id/review",
  asyncHandler(VideographerController.reviewSubmission)
);
router.get(
  "/assignments",
  asyncHandler(VideographerController.listAssignments)
);
router.get(
  "/assignments/:status",
  asyncHandler(VideographerController.listAssignments)
);
router.get(
  "/assignments/detailed/list",
  asyncHandler(VideographerController.listAssignmentsDetailed)
);
router.get("/profile/me", asyncHandler(VideographerController.getSelfProfile));
router.get(
  "/earnings/summary",
  asyncHandler(VideographerController.earningsSummary)
);

// Portfolio management routes
router.post(
  "/portfolio",
  dynamicUpload([
    { name: "file", maxCount: 1 },
    { name: "portfolio", maxCount: 1 },
  ]),
  s3UploaderMiddleware("videographer/portfolio"),
  asyncHandler(VideographerController.addPortfolio)
);
router.delete("/portfolio", asyncHandler(VideographerController.removePortfolio));
router.delete(
  "/portfolio/:id",
  asyncHandler(VideographerController.removePortfolio)
);

// Admin
router.get(
  "/admin",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(VideographerController.list)
);
router.get(
  "/admin/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(VideographerController.list)
);
router.post(
  "/admin",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(VideographerController.create)
);
router
  .route("/admin/:status(pending|approved|rejected|suspended)/:id?")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(VideographerController.listByStatusParam)
  )
  .post(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(VideographerController.createByStatus)
  )
  .put(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(VideographerController.updateByStatus)
  )
  .delete(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(VideographerController.removeByStatus)
  );
router.get(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(VideographerController.getById)
);
router.put(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(VideographerController.update)
);
router.delete(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(VideographerController.remove)
);
router.post(
  "/admin/:id/approve",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(VideographerController.approve)
);

export default router;
