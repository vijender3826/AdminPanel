import { Router } from "express";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { PaymentsController } from "./payments.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";

const router = Router();

router.use(authenticateToken);

router.post("/withdraw", asyncHandler(PaymentsController.withdraw));
router.get("/wallet", asyncHandler(PaymentsController.wallet));
router.get(
  "/admin/payouts",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(PaymentsController.adminList)
);
router.put(
  "/admin/payouts/:id",
  authorize(AdminRole.ADMIN, AdminRole.SUPER_ADMIN),
  asyncHandler(PaymentsController.adminUpdate)
);

export default router;
