import { Router } from "express";
import { AdminController } from "./admin.controller";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";

const adminRouter = Router();

// Public routes
adminRouter.post("/login", asyncHandler(AdminController.loginAdmin));

// Protected routes
adminRouter.use(authenticateToken);

adminRouter.get(
  "/current/user",
  authorize(AdminRole.ADMIN, AdminRole.SUB_ADMIN, AdminRole.SUPPORT_ADMIN),
  asyncHandler(AdminController.getCurrentAdmin)
);

adminRouter.post(
  "/",
  authorize(AdminRole.ADMIN),
  asyncHandler(AdminController.createAdmin)
);

adminRouter
  .route("/")
  .get(
    authorize(AdminRole.ADMIN, AdminRole.SUB_ADMIN, AdminRole.SUPPORT_ADMIN),
    asyncHandler(AdminController.getAllAdmins)
  );

adminRouter
  .route("/:id")
  .get(
    authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
    asyncHandler(AdminController.getAdminById)
  )
  .put(
    authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
    asyncHandler(AdminController.updateAdmin)
  );

export default adminRouter;
