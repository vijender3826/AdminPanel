import { Router } from "express";
import { EducatorController } from "./educator.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { AdminRole } from "../../modals/admin.model";

const router = Router();

router.use(authenticateToken);

router.post("/apply", asyncHandler(EducatorController.apply));
router.get("/application", asyncHandler(EducatorController.getMyApplication));
router.put("/application", asyncHandler(EducatorController.updateSelf));
router.delete("/application", asyncHandler(EducatorController.removeSelf));

router.get(
  "/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.list)
);
router.get(
  "/admin/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.list)
);
router.post(
  "/admin/:id/approve",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.approve)
);
router.get(
  "/admin/pending",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.listPending)
);
router.get(
  "/admin/approved",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.listApproved)
);
router.get(
  "/admin/rejected",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.listRejected)
);
router.get(
  "/admin/suspended",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.listSuspended)
);
router
  .route("/admin/:status(pending|approved|rejected|suspended)/:id?")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(EducatorController.listByStatusParam)
  )
  .post(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "certificates", maxCount: 10 },
    ]),
    s3UploaderMiddleware("educator"),
    asyncHandler(EducatorController.createByStatus)
  )
  .put(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "certificates", maxCount: 10 },
    ]),
    s3UploaderMiddleware("educator"),
    asyncHandler(EducatorController.updateByStatus)
  )
  .delete(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(EducatorController.removeByStatus)
  );
router.get(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.getById)
);
router.put(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  dynamicUpload([
    { name: "profilePicture", maxCount: 1 },
    { name: "heroImage", maxCount: 1 },
    { name: "certificates", maxCount: 10 },
  ]),
  s3UploaderMiddleware("educator"),
  asyncHandler(EducatorController.update)
);
router.delete(
  "/admin/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.remove)
);
router.get(
  "/admin",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(EducatorController.list)
);

router
  .route("/:id")
  .get(asyncHandler(EducatorController.getById))
  .put(asyncHandler(EducatorController.updateSelf))
  .delete(asyncHandler(EducatorController.removeSelf));

export default router;
