import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken } from "../../middlewares/authMiddleware";
import { WalletController } from "./wallet.controller";

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

router
  .get("/balance", asyncHandler(WalletController.getBalance))
  .get("/summary", asyncHandler(WalletController.getSummary))
  .get("/history", asyncHandler(WalletController.getTransactionHistory))
  .get("/conversion-history", asyncHandler(WalletController.getConversionHistory))
  .get("/withdraw-request", asyncHandler(WalletController.getWithdrawalRequest))
  .get("/withdraw-requests", asyncHandler(WalletController.getWithdrawalRequests))
  .post("/convert-coins", asyncHandler(WalletController.convertCoins))
  .post("/withdraw", asyncHandler(WalletController.withdraw));

export default router;
