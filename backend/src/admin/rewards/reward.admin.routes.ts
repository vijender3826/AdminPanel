import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { RewardAdminController } from "./reward.admin.controller";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .get("/wallets", asyncHandler(RewardAdminController.listWallets))
  .post("/wallets/adjust", asyncHandler(RewardAdminController.adjustWallet))
  .get("/withdrawals", asyncHandler(RewardAdminController.listWithdrawals))
  .get("/withdrawals/:id", asyncHandler(RewardAdminController.getWithdrawalById))
  .put("/withdrawals/:id", asyncHandler(RewardAdminController.updateWithdrawal))
  .get("/transactions", asyncHandler(RewardAdminController.listTransactions))
  .get("/game-rounds", asyncHandler(RewardAdminController.listGameRounds))
  .get("/vouchers", asyncHandler(RewardAdminController.manageVouchers))
  .post("/vouchers", asyncHandler(RewardAdminController.createVoucher))
  .put("/vouchers/:id", asyncHandler(RewardAdminController.updateVoucher))
  .delete("/vouchers/:id", asyncHandler(RewardAdminController.deleteVoucher))
  .get("/redemptions", asyncHandler(RewardAdminController.listRedemptions))
  .get("/overview", asyncHandler(RewardAdminController.overview));

export default router;
