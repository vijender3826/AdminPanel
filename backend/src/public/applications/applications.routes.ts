import { Router } from "express";
import { ApplicationsController } from "./applications.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authorize, authenticateToken } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";

const router = Router();

router.use(authenticateToken);

router.get(
  "/all/admin/applications",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(ApplicationsController.getAll)
);

export default router;
