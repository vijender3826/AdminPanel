import { Router } from "express";
import { UserController } from "./user.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  getAllNotifications,
  getNotificationStats,
  markNotificationRead,
} from "../../services/notification.service";
import {
  anyUpload,
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { AuthController } from "../../services/truecaller.service";
import { AdminRole } from "../../modals/admin.model";

const router = Router();

/* ----------- PUBLIC ROUTES ----------- */
router.post("/", asyncHandler(UserController.createUser));
router.post("/login", asyncHandler(UserController.loginUser));
// router.post("/send-otp", asyncHandler(UserController.generateOtp));
// router.post("/verify-otp", asyncHandler(UserController.verifyOtp));
router.post("/social-login", asyncHandler(UserController.socialLogin));

/* ----------- NEW AUTH FLOW ROUTES ----------- */
router.post("/auth/send-otp", asyncHandler(UserController.sendOtpForAuth));
router.post("/auth/verify-otp", asyncHandler(UserController.verifyOtpForAuth));

router.get("/otp/all", asyncHandler(UserController.getAllOTPLogs));
router.get("/by/:username", asyncHandler(UserController.getUserByUsername));
router.post("/truecaller-login", asyncHandler(AuthController.truecallerLogin));

/* ----------- PROTECTED ROUTES ----------- */
router.use(authenticateToken);
router
  .route("/")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(UserController.getAllUsers)
  )
  .put(
    anyUpload(),
    s3UploaderMiddleware("profile"),
    asyncHandler(UserController.updateUser)
  )
  .delete(asyncHandler(UserController.deleteUserById));

router.put("/profile", asyncHandler(UserController.updateUser));
router.get("/profile", asyncHandler(UserController.getProfile));
router.put("/change-password", asyncHandler(UserController.changePassword));
router.put("/fcm-token", asyncHandler(UserController.upsertFcmToken));
router.delete("/fcm-token", asyncHandler(UserController.removeFcmToken));
router.put("/profile/basic", asyncHandler(UserController.updateProfileBasic));
router.get("/bank-details", asyncHandler(UserController.getMyBankDetails));
router.put("/bank-details", asyncHandler(UserController.updateUserBankDetails));
router.put(
  "/profile/avatar",
  dynamicUpload([{ name: "profilePicture", maxCount: 1 }]),
  s3UploaderMiddleware("profile"),
  asyncHandler(UserController.updateProfileAvatar)
);
router.put(
  "/profile/interests",
  asyncHandler(UserController.updateProfileInterests)
);

router.get("/get-current", asyncHandler(UserController.getCurrentUser));

// Status-based user listing and updates (admin)
router.get(
  "/admin",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(UserController.getAllUsers)
);
router.post(
  "/admin",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  anyUpload(),
  s3UploaderMiddleware("profile"),
  asyncHandler(UserController.createUser)
);
router.put(
  "/admin/:id/bank-details",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(UserController.updateUserBankDetails)
);

// Status route with explicit pattern to avoid matching ids
router
  .route("/admin/:status(active|inactive|suspended|pending_verification)/:id?")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(UserController.getUsersByStatus)
  )
  .post(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(UserController.createUserByStatus)
  )
  .put(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(UserController.updateUserStatusPreset)
  )
  .delete(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(UserController.deleteUserById)
  );

router
  .route("/admin/:id")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(UserController.getUserById)
  )
  .put(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    anyUpload(),
    s3UploaderMiddleware("profile"),
    asyncHandler(UserController.updateUser)
  )
  .delete(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(UserController.deleteUserById)
  );

/* ----------- NOTIFICATIONS ----------- */
router.get("/notifications", asyncHandler(getAllNotifications));
router.get("/notifications-stats", asyncHandler(getNotificationStats));
router.put("/notifications/mark-read", asyncHandler(markNotificationRead));

/* ----------- DYNAMIC USER-TYPE ROUTES ----------- */
router
  .route("/:id")
  .get(asyncHandler(UserController.getUserById))
  .put(
    anyUpload(),
    s3UploaderMiddleware("profile"),
    asyncHandler(UserController.updateUser)
  )
  .patch(
    authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
    asyncHandler(UserController.updateUserStatus)
  )
  .delete(asyncHandler(UserController.deleteUserById));

export default router;
