import { Router } from "express";
import { InfluencerController } from "./influencer.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { AdminRole } from "../../modals/admin.model";

const router = Router();

// Public routes
router.get("/public", asyncHandler(InfluencerController.listPublic));
router.get("/public/search", asyncHandler(InfluencerController.searchPublic));
router.get("/public/:id", asyncHandler(InfluencerController.getPublicById));

router.use(authenticateToken);

// router.post("/apply", asyncHandler(InfluencerController.apply));
router.get("/application", asyncHandler(InfluencerController.getMyApplication));
router.put("/application", asyncHandler(InfluencerController.updateSelf));
router.delete("/application", asyncHandler(InfluencerController.removeSelf));

// Portfolio management routes
router.post(
  "/portfolio",
  dynamicUpload([
    { name: "file", maxCount: 1 },
    { name: "portfolio", maxCount: 1 },
  ]),
  s3UploaderMiddleware("influencer/portfolio"),
  asyncHandler(InfluencerController.addPortfolio),
);
router.delete("/portfolio", asyncHandler(InfluencerController.removePortfolio));
router.delete(
  "/portfolio/:id",
  asyncHandler(InfluencerController.removePortfolio),
);

// Admin applications alias
router.get(
  "/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.list),
);

router.get(
  "/admin/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.list),
);

router.get(
  "/admin/pending",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.listPending),
);
router.get(
  "/admin/approved",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.listApproved),
);
router.get(
  "/admin/rejected",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.listRejected),
);
router.get(
  "/admin/suspended",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.listSuspended),
);
router
  .route("/admin/:status(pending|approved|rejected|suspended)/:id?")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(InfluencerController.listByStatusParam),
  )
  .post(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "portfolio", maxCount: 10 },
    ]),
    s3UploaderMiddleware("influencer"),
    asyncHandler(InfluencerController.createByStatus),
  )
  .put(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "portfolio", maxCount: 10 },
    ]),
    s3UploaderMiddleware("influencer"),
    asyncHandler(InfluencerController.updateByStatus),
  )
  .delete(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(InfluencerController.removeByStatus),
  );
router.get(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.getById),
);
router.put(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  dynamicUpload([
    { name: "profilePicture", maxCount: 1 },
    { name: "heroImage", maxCount: 1 },
    { name: "portfolio", maxCount: 10 },
  ]),
  s3UploaderMiddleware("influencer"),
  asyncHandler(InfluencerController.update),
);
router.delete(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.remove),
);

router.post(
  "/admin/:id/approve",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.approve),
);
router.get(
  "/admin",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.list),
);
router.get(
  "/admin/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(InfluencerController.list),
);

router.get("/:id", asyncHandler(InfluencerController.getById));
router.put("/:id", asyncHandler(InfluencerController.updateSelf));
router.delete("/:id", asyncHandler(InfluencerController.removeSelf));

export default router;
