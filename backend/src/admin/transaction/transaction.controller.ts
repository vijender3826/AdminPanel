import { Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { TransactionService } from "../../services/transaction.service";
import mongoose from "mongoose";
import { AdminRole } from "../../modals/admin.model";

const isAdminUser = (user: any) =>
  !!user?.role && Object.values(AdminRole).includes(user.role);

const getTransactionOwnerId = (transaction: any) =>
  String(transaction?.userId?._id || transaction?.userId || "");

export class TransactionController {
  /**
   * Get all transactions (Admin only)
   */
  static async getAllTransactions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const {
        status,
        type,
        source,
        startDate,
        endDate,
        searchTerm,
        page = 1,
        limit = 50,
      } = req.query;

      if (!isAdminUser((req as any).user)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      const filters: any = {};
      if (status) filters.status = status;
      if (type) filters.type = type;
      if (source) filters.source = source;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);
      if (searchTerm) filters.searchTerm = searchTerm;

      const result = await TransactionService.getAllTransactions(
        filters,
        {
          page: Number(page),
          limit: Number(limit),
        }
      );

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result: result.transactions,
            transactions: result.transactions,
            pagination: {
              page: Number(page),
              limit: Number(limit),
              total: result.total,
              pages: Math.ceil(result.total / Number(limit)),
            },
          },
          "Transactions fetched successfully"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user transactions
   */
  static async getUserTransactions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user?._id;
      const { status, type, source, startDate, endDate, page = 1, limit = 20 } =
        req.query;

      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const filters: any = {};
      if (status) filters.status = status;
      if (type) filters.type = type;
      if (source) filters.source = source;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);

      const result = await TransactionService.getTransactionsByUserId(
        userId,
        filters,
        {
          page: Number(page),
          limit: Number(limit),
        }
      );

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result: result.transactions,
            transactions: result.transactions,
            pagination: {
              page: Number(page),
              limit: Number(limit),
              total: result.total,
              pages: Math.ceil(result.total / Number(limit)),
            },
          },
          "User transactions fetched successfully"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transaction by ID
   */
  static async getTransactionById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { transactionId } = req.params;

      const transaction = await TransactionService.getTransactionById(transactionId);

      if (!transaction) {
        return res
          .status(404)
          .json(new ApiError(404, "Transaction not found"));
      }

      const user = (req as any).user;
      if (!isAdminUser(user) && getTransactionOwnerId(transaction) !== String(user?._id)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      return res.status(200).json(
        new ApiResponse(200, transaction, "Transaction fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transaction by transaction ID
   */
  static async getByTransactionId(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { txnId } = req.params;

      const transaction = await TransactionService.getByTransactionId(txnId);

      if (!transaction) {
        return res
          .status(404)
          .json(new ApiError(404, "Transaction not found"));
      }

      const user = (req as any).user;
      if (!isAdminUser(user) && getTransactionOwnerId(transaction) !== String(user?._id)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      return res.status(200).json(
        new ApiResponse(200, transaction, "Transaction fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get campaign transactions
   */
  static async getCampaignTransactions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { campaignId } = req.params;
      const { page = 1, limit = 50 } = req.query;

      if (!isAdminUser((req as any).user)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      if (!mongoose.Types.ObjectId.isValid(campaignId)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid campaign ID"));
      }

      const result = await TransactionService.getTransactionsByCampaignId(
        campaignId,
        {
          page: Number(page),
          limit: Number(limit),
        }
      );

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result: result.transactions,
            transactions: result.transactions,
            pagination: {
              page: Number(page),
              limit: Number(limit),
              total: result.total,
              pages: Math.ceil(result.total / Number(limit)),
            },
          },
          "Campaign transactions fetched successfully"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get transaction statistics
   */
  static async getTransactionStats(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user?._id;
      const { campaignId, startDate, endDate } = req.query;

      const filters: any = {};

      if (req.query.userId && (req as any).user?.role === "admin") {
        filters.userId = req.query.userId;
      } else if (userId) {
        filters.userId = userId;
      }

      if (campaignId) filters.campaignId = campaignId;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);

      const stats = await TransactionService.getTransactionStats(filters);

      return res.status(200).json(
        new ApiResponse(200, stats, "Transaction statistics fetched successfully")
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get dashboard statistics (overview)
   */
  static async getDashboardStats(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!isAdminUser((req as any).user)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      const stats = await TransactionService.getTransactionStats();

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            overview: stats,
          },
          "Dashboard statistics fetched successfully"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Export transactions (CSV or JSON)
   */
  static async exportTransactions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const {
        status,
        type,
        source,
        startDate,
        endDate,
        format = "json",
      } = req.query;

      if (!isAdminUser((req as any).user)) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      const filters: any = {};
      if (status) filters.status = status;
      if (type) filters.type = type;
      if (source) filters.source = source;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);

      const result = await TransactionService.getAllTransactions(filters, {
        page: 1,
        limit: 10000, // Limit exports
      });

      if (format === "csv") {
        // Generate CSV
        const csvHeader =
          "Transaction ID,User,Amount,Type,Status,Payment Method,Created At\n";
        const csvRows = result.transactions
          .map(
            (t) =>
              `"${t.transactionId}","${
                (t.userId as any)?.firstName || "N/A"
              }",${t.amount},"${t.type}","${t.status}","${
                t.paymentMethod || "N/A"
              }","${t.createdAt}"`
          )
          .join("\n");

        res.setHeader("Content-Type", "text/csv");
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="transactions.csv"'
        );
        return res.send(csvHeader + csvRows);
      }

      // Default to JSON
      res.setHeader("Content-Type", "application/json");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="transactions.json"'
      );
      return res.json(result.transactions);
    } catch (error) {
      next(error);
    }
  }
}
