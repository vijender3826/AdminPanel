import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { BankController } from "./bank.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .route("/")
  .get(asyncHandler(BankController.getAllBanks))
  .post(asyncHandler(BankController.createBank));

router
  .route("/:id")
  .get(asyncHandler(BankController.getBankById))
  .put(asyncHandler(BankController.updateBankById))
  .delete(asyncHandler(BankController.deleteBankById));

export default router;
