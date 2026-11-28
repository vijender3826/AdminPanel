import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import { WalletService } from "../../services/wallet.service";
import { PaymentService } from "../../services/payment.service";

export class WalletController {
  /**
   * GET /wallet/balance
   * Get user's wallet balance and details
   */
  static async getBalance(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        throw new ApiError(401, "Unauthorized");
      }

      const walletDetails = await WalletService.getWalletDetails(
        new mongoose.Types.ObjectId(userId)
      );

      return res.status(200).json(
        new ApiResponse(200, walletDetails, "Wallet details fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /wallet/convert-coins
   * Convert reward coins to money
   * Body: { coins: number }
   */
  static async convertCoins(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        throw new ApiError(401, "Unauthorized");
      }

      const { coins } = req.body;

      if (!coins || typeof coins !== "number") {
        throw new ApiError(400, "Coins amount is required and must be a number");
      }

      const result = await WalletService.convertCoinsToMoney(
        new mongoose.Types.ObjectId(userId),
        coins
      );

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            coinsConverted: result.coinsConverted,
            amountReceived: result.amountReceived,
            conversionRate: result.conversionRate,
            newCoinBalance: result.newCoinBalance,
            newMoneyBalance: result.newMoneyBalance,
            currency: result.currency,
          },
          "Coins converted to money successfully"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /wallet/summary
   * Get wallet summary with all balances
   */
  static async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        throw new ApiError(401, "Unauthorized");
      }

      const summary = await WalletService.getWalletSummary(
        new mongoose.Types.ObjectId(userId)
      );

      return res.status(200).json(
        new ApiResponse(200, summary, "Wallet summary fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /wallet/conversion-history
   * Get conversion history
   */
  static async getConversionHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        throw new ApiError(401, "Unauthorized");
      }

      const history = await WalletService.getConversionHistory(
        new mongoose.Types.ObjectId(userId)
      );

      return res.status(200).json(
        new ApiResponse(200, history, "Conversion history fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /wallet/withdraw
   * Withdraw money from wallet
   * Body: { amount: number }
   */
  static async withdraw(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        throw new ApiError(401, "Unauthorized");
      }

      const amount = Number(req.body?.amount);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new ApiError(400, "Withdrawal amount is required and must be a number");
      }

      const result = await WalletService.withdrawMoney(
        new mongoose.Types.ObjectId(userId),
        amount
      );

      return res.status(200).json(
        new ApiResponse(200, result, "Withdrawal initiated successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /wallet/withdraw-request
   * Get latest withdrawal request for the logged-in user
   */
  static async getWithdrawalRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        throw new ApiError(401, "Unauthorized");
      }

      const request = await PaymentService.getCurrentWithdrawalRequest(
        new mongoose.Types.ObjectId(userId)
      );

      if (!request) {
        throw new ApiError(404, "Withdrawal request not found");
      }

      return res.status(200).json(
        new ApiResponse(200, request, "Withdrawal request fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /wallet/withdraw-requests
   * Get all withdrawal requests for the logged-in user
   */
  static async getWithdrawalRequests(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        throw new ApiError(401, "Unauthorized");
      }

      const requests = await PaymentService.getWithdrawalRequests(
        new mongoose.Types.ObjectId(userId)
      );

      return res.status(200).json(
        new ApiResponse(200, requests, "Withdrawal requests fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /wallet/history
   * Get complete transaction history (coins + conversions)
   * Query params: limit, offset
   */
  static async getTransactionHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        throw new ApiError(401, "Unauthorized");
      }

      const limit = Math.min(parseInt(req.query.limit as string) || 50, 500);
      const offset = parseInt(req.query.offset as string) || 0;

      const history = await WalletService.getTransactionHistory(
        new mongoose.Types.ObjectId(userId),
        limit,
        offset
      );

      return res.status(200).json(
        new ApiResponse(200, history, "Transaction history fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }
}
