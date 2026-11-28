import { Router } from "express";
import { TransactionController } from "./transaction.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken } from "../../middlewares/authMiddleware";

const router = Router();

/**
 * User/Public Routes
 */

router.use(authenticateToken);

// get my transactions
router.get("/me", asyncHandler(TransactionController.getUserTransactions));

// Get user transaction statistics
router.get(
  "/my-stats",
  asyncHandler(TransactionController.getTransactionStats)
);

// Get transaction by ID
router.get(
  "/:transactionId",
  asyncHandler(TransactionController.getTransactionById)
);

// Get transaction by transaction ID (TXN-*)
router.get(
  "/txn/:txnId",
  asyncHandler(TransactionController.getByTransactionId)
);

/**
 * Admin Routes
 */

// Get all transactions
router.get(
  "/",
  asyncHandler(TransactionController.getAllTransactions)
);

// Get campaign transactions
router.get(
  "/campaign/:campaignId",
  asyncHandler(TransactionController.getCampaignTransactions)
);

// Get dashboard statistics
router.get(
  "/dashboard/stats",
  asyncHandler(TransactionController.getDashboardStats)
);

// Export transactions
router.get(
  "/export/transactions",
  asyncHandler(TransactionController.exportTransactions)
);

export default router;
