import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken } from "../../middlewares/authMiddleware";
import { RewardController } from "./reward.controller";

const router = express.Router();

router.use(authenticateToken);

router.get("/wallet", asyncHandler(RewardController.getWallet));
router.get("/wallet/summary", asyncHandler(RewardController.getWalletSummary));
router.get("/transactions", asyncHandler(RewardController.getTransactions));
router.get(
  "/transactions/recent",
  asyncHandler(RewardController.getRecentTransactions)
);
router.get("/spin", asyncHandler(RewardController.getSpinStatus));
router.post("/spin", asyncHandler(RewardController.spin));
router.post("/checkout/refund", asyncHandler(RewardController.refundCheckoutCoins));
router.post("/vouchers/redeem", asyncHandler(RewardController.redeemVoucher));
router.get("/vouchers", asyncHandler(RewardController.getVouchers));
router.get("/catalog", asyncHandler(RewardController.getVoucherCatalog));

export default router;
