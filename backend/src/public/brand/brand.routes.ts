import { Router } from "express";
import { BrandController } from "./brand.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { AdminRole } from "../../modals/admin.model";

const router = Router();

// Public routes
router.get("/public", asyncHandler(BrandController.listPublic));
router.get("/public/:id", asyncHandler(BrandController.getPublicById));

router.use(authenticateToken);

// User side
router.post(
  "/apply",
  dynamicUpload([
    { name: "profilePicture", maxCount: 1 },
    { name: "heroImage", maxCount: 1 },
    { name: "logo", maxCount: 1 },
    { name: "registrationDoc", maxCount: 1 },
    { name: "gstDocument", maxCount: 1 },
    { name: "panDocument", maxCount: 1 },
    { name: "msmeDocument", maxCount: 1 },
    { name: "incorporationCertificate", maxCount: 1 },
    { name: "businessLicense", maxCount: 1 },
  ]),
  s3UploaderMiddleware("brand"),
  asyncHandler(BrandController.apply)
);
router.get("/application", asyncHandler(BrandController.getMyApplication));
router.put(
  "/application",
  dynamicUpload([
    { name: "profilePicture", maxCount: 1 },
    { name: "heroImage", maxCount: 1 },
    { name: "logo", maxCount: 1 },
    { name: "registrationDoc", maxCount: 1 },
    { name: "gstDocument", maxCount: 1 },
    { name: "panDocument", maxCount: 1 },
    { name: "msmeDocument", maxCount: 1 },
    { name: "incorporationCertificate", maxCount: 1 },
    { name: "businessLicense", maxCount: 1 },
  ]),
  s3UploaderMiddleware("brand"),
  asyncHandler(BrandController.updateSelf)
);
router.delete("/application", asyncHandler(BrandController.removeSelf));

// Admin applications alias
router.get(
  "/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(BrandController.list)
);

router.get(
  "/admin/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(BrandController.list)
);

// Admin side
router
  .route("/admin")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.list)
  )
  .post(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "logo", maxCount: 1 },
      { name: "registrationDoc", maxCount: 1 },
      { name: "gstDocument", maxCount: 1 },
      { name: "panDocument", maxCount: 1 },
      { name: "msmeDocument", maxCount: 1 },
      { name: "incorporationCertificate", maxCount: 1 },
      { name: "businessLicense", maxCount: 1 },
    ]),
    s3UploaderMiddleware("brand"),
    asyncHandler(BrandController.create)
  );
router.get(
  "/admin/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(BrandController.list)
);

router
  .route("/admin/pending")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.listPending)
  );
router
  .route("/admin/approved")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.listApproved)
  );
router
  .route("/admin/rejected")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.listRejected)
  );
router
  .route("/admin/suspended")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.listSuspended)
  );

router
  .route("/admin/:status(pending|approved|rejected|suspended)/:id?")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.listByStatusParam)
  )
  .post(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "logo", maxCount: 1 },
      { name: "registrationDoc", maxCount: 1 },
      { name: "gstDocument", maxCount: 1 },
      { name: "panDocument", maxCount: 1 },
      { name: "msmeDocument", maxCount: 1 },
      { name: "incorporationCertificate", maxCount: 1 },
      { name: "businessLicense", maxCount: 1 },
    ]),
    s3UploaderMiddleware("brand"),
    asyncHandler(BrandController.createByStatus)
  )
  .put(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "logo", maxCount: 1 },
      { name: "registrationDoc", maxCount: 1 },
      { name: "gstDocument", maxCount: 1 },
      { name: "panDocument", maxCount: 1 },
      { name: "msmeDocument", maxCount: 1 },
      { name: "incorporationCertificate", maxCount: 1 },
      { name: "businessLicense", maxCount: 1 },
    ]),
    s3UploaderMiddleware("brand"),
    asyncHandler(BrandController.updateByStatus)
  )
  .delete(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.removeByStatus)
  );

router
  .route("/admin/:id")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.getById)
  )
  .put(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "logo", maxCount: 1 },
      { name: "registrationDoc", maxCount: 1 },
      { name: "gstDocument", maxCount: 1 },
      { name: "panDocument", maxCount: 1 },
      { name: "msmeDocument", maxCount: 1 },
      { name: "incorporationCertificate", maxCount: 1 },
      { name: "businessLicense", maxCount: 1 },
    ]),
    s3UploaderMiddleware("brand"),
    asyncHandler(BrandController.update)
  )
  .delete(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(BrandController.remove)
  );
router.post(
  "/admin/:id/approve",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(BrandController.approve)
);

router
  .route("/:id")
  .get(asyncHandler(BrandController.getById))
  .put(
    dynamicUpload([
      { name: "profilePicture", maxCount: 1 },
      { name: "heroImage", maxCount: 1 },
      { name: "logo", maxCount: 1 },
      { name: "registrationDoc", maxCount: 1 },
    ]),
    s3UploaderMiddleware("brand"),
    asyncHandler(BrandController.updateSelf)
  )
  .delete(asyncHandler(BrandController.removeSelf));

export default router;
