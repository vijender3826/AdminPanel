import mongoose from "mongoose";
import Transaction, {
  ITransaction,
  TransactionType,
  TransactionStatus,
  TransactionPaymentStatus,
  TransactionSource,
} from "../modals/transaction.model";
import ApiError from "../utils/ApiError";
import { logger } from "../config/logger";

export class TransactionService {
  static paymentStatusFromTransactionStatus(
    status: TransactionStatus
  ): TransactionPaymentStatus {
    switch (status) {
      case "completed":
        return "paid";
      case "failed":
        return "failed";
      case "cancelled":
        return "cancelled";
      default:
        return "pending";
    }
  }

  /**
   * Generate unique transaction ID
   */
  static generateTransactionId(): string {
    const now = new Date();
    const date = now.toISOString().split("T")[0].replace(/-/g, "");
    const random = Math.random().toString(36).substr(2, 9).toUpperCase();
    return `TXN-${date}-${random}`;
  }

  /**
   * Create a new transaction
   */
  static async createTransaction(data: Partial<ITransaction>): Promise<ITransaction> {
    try {
      const transactionId = this.generateTransactionId();
      const transaction = await Transaction.create({
        ...data,
        transactionId,
        paymentStatus:
          data.paymentStatus ||
          this.paymentStatusFromTransactionStatus(
            (data.status as TransactionStatus) || "pending"
          ),
        initiatedAt: new Date(),
      });
      
      logger.info(`✅ Transaction created: ${transactionId}`);
      return transaction;
    } catch (error: any) {
      logger.error(`❌ Failed to create transaction: ${error.message}`);
      throw new ApiError(500, `Failed to create transaction: ${error.message}`);
    }
  }

  /**
   * Get transaction by ID
   */
  static async getTransactionById(id: string): Promise<ITransaction | null> {
    try {
      const result = await Transaction.findById(id)
        .populate("userId", "firstName lastName email mobile")
        .populate("relatedUserId", "firstName lastName email mobile")
        .populate("recipientId", "firstName lastName email mobile")
        .lean() as any;
      return result as ITransaction | null;
    } catch (error: any) {
      throw new ApiError(500, `Failed to fetch transaction: ${error.message}`);
    }
  }

  /**
   * Get transaction by transaction ID
   */
  static async getByTransactionId(transactionId: string): Promise<ITransaction | null> {
    try {
      const result = await Transaction.findOne({ transactionId })
        .populate("userId", "firstName lastName email mobile")
        .populate("relatedUserId", "firstName lastName email mobile")
        .populate("recipientId", "firstName lastName email mobile")
        .lean() as any;
      return result as ITransaction | null;
    } catch (error: any) {
      throw new ApiError(500, `Failed to fetch transaction: ${error.message}`);
    }
  }

  /**
   * Get transaction by Razorpay order ID
   */
  static async getByRazorpayOrderId(
    razorpayOrderId: string
  ): Promise<ITransaction | null> {
    try {
      const result = await Transaction.findOne({ razorpayOrderId })
        .populate("userId", "firstName lastName email mobile")
        .populate("relatedUserId", "firstName lastName email mobile")
        .populate("recipientId", "firstName lastName email mobile")
        .lean() as any;
      return result as ITransaction | null;
    } catch (error: any) {
      throw new ApiError(500, `Failed to fetch transaction: ${error.message}`);
    }
  }

  /**
   * Update transaction status
   */
  static async updateTransactionStatus(
    transactionId: string,
    status: TransactionStatus,
    additionalData?: Partial<ITransaction>
  ): Promise<ITransaction | null> {
    try {
      const updateData: any = { status };
      updateData.paymentStatus = this.paymentStatusFromTransactionStatus(status);

      if (status === "completed") {
        updateData.completedAt = new Date();
      } else if (status === "failed") {
        updateData.failedAt = new Date();
      } else if (status === "cancelled") {
        updateData.cancelledAt = new Date();
      }

      const transaction = await Transaction.findOneAndUpdate(
        { transactionId },
        { ...updateData, ...additionalData },
        { new: true }
      );

      if (!transaction) {
        throw new ApiError(404, "Transaction not found");
      }

      logger.info(`✅ Transaction ${transactionId} updated to ${status}`);
      return transaction;
    } catch (error: any) {
      logger.error(`❌ Failed to update transaction: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get transactions by user ID with pagination and filters
   */
  static async getTransactionsByUserId(
    userId: string | mongoose.Types.ObjectId,
    filters?: {
      status?: TransactionStatus;
      type?: TransactionType;
      source?: TransactionSource;
      startDate?: Date;
      endDate?: Date;
    },
    pagination?: {
      page?: number;
      limit?: number;
    }
  ): Promise<{ transactions: ITransaction[]; total: number }> {
    try {
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      const query: any = { userId: new mongoose.Types.ObjectId(userId) };

      if (filters?.status) query.status = filters.status;
      if (filters?.type) query.type = filters.type;
      if (filters?.source) query.source = filters.source;

      if (filters?.startDate || filters?.endDate) {
        query.createdAt = {};
        if (filters.startDate) query.createdAt.$gte = filters.startDate;
        if (filters.endDate) query.createdAt.$lte = filters.endDate;
      }

      const transactions = (await Transaction.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("userId", "firstName lastName email mobile")
        .populate("relatedUserId", "firstName lastName email mobile")
        .lean() as any) as ITransaction[];

      const total = await Transaction.countDocuments(query);

      return { transactions, total };
    } catch (error: any) {
      throw new ApiError(500, `Failed to fetch transactions: ${error.message}`);
    }
  }

  /**
   * Get transactions by campaign ID
   */
  static async getTransactionsByCampaignId(
    campaignId: string | mongoose.Types.ObjectId,
    pagination?: { page?: number; limit?: number }
  ): Promise<{ transactions: ITransaction[]; total: number }> {
    try {
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 50;
      const skip = (page - 1) * limit;

      const transactions = (await Transaction.find({ campaignId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("userId", "firstName lastName email mobile")
        .populate("relatedUserId", "firstName lastName email mobile")
        .lean() as any) as ITransaction[];

      const total = await Transaction.countDocuments({ campaignId });

      return { transactions, total };
    } catch (error: any) {
      throw new ApiError(500, `Failed to fetch transactions: ${error.message}`);
    }
  }

  /**
   * Get transaction statistics
   */
  static async getTransactionStats(filters?: {
    userId?: string | mongoose.Types.ObjectId;
    campaignId?: string | mongoose.Types.ObjectId;
    startDate?: Date;
    endDate?: Date;
  }): Promise<{
    totalTransactions: number;
    totalCompleted: number;
    totalPending: number;
    totalFailed: number;
    totalCancelled: number;
    totalAmount: number;
    completedAmount: number;
  }> {
    try {
      const query: any = {};

      if (filters?.userId) query.userId = new mongoose.Types.ObjectId(filters.userId);
      if (filters?.campaignId) query.campaignId = new mongoose.Types.ObjectId(filters.campaignId);

      if (filters?.startDate || filters?.endDate) {
        query.createdAt = {};
        if (filters.startDate) query.createdAt.$gte = filters.startDate;
        if (filters.endDate) query.createdAt.$lte = filters.endDate;
      }

      const pipeline = [
        { $match: query },
        {
          $group: {
            _id: null,
            totalTransactions: { $sum: 1 },
            totalCompleted: {
              $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
            },
            totalPending: {
              $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
            },
            totalFailed: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
            totalCancelled: {
              $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
            },
            totalAmount: { $sum: "$amount" },
            completedAmount: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, "$amount", 0],
              },
            },
          },
        },
      ];

      const result = await Transaction.aggregate(pipeline);

      if (!result || result.length === 0) {
        return {
          totalTransactions: 0,
          totalCompleted: 0,
          totalPending: 0,
          totalFailed: 0,
          totalCancelled: 0,
          totalAmount: 0,
          completedAmount: 0,
        };
      }

      return result[0];
    } catch (error: any) {
      throw new ApiError(500, `Failed to fetch transaction stats: ${error.message}`);
    }
  }

  /**
   * Get all transactions with filters (for admin)
   */
  static async getAllTransactions(filters?: {
    status?: TransactionStatus;
    type?: TransactionType;
    source?: TransactionSource;
    startDate?: Date;
    endDate?: Date;
    searchTerm?: string;
  }, pagination?: {
    page?: number;
    limit?: number;
  }): Promise<{ transactions: ITransaction[]; total: number }> {
    try {
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 50;
      const skip = (page - 1) * limit;

      const query: any = {};

      if (filters?.status) query.status = filters.status;
      if (filters?.type) query.type = filters.type;
      if (filters?.source) query.source = filters.source;

      if (filters?.startDate || filters?.endDate) {
        query.createdAt = {};
        if (filters.startDate) query.createdAt.$gte = filters.startDate;
        if (filters.endDate) query.createdAt.$lte = filters.endDate;
      }

      if (filters?.searchTerm) {
        query.$or = [
          { transactionId: new RegExp(filters.searchTerm, "i") },
          { referenceNumber: new RegExp(filters.searchTerm, "i") },
        ];
      }

      const transactions = (await Transaction.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("userId", "firstName lastName email mobile")
        .populate("relatedUserId", "firstName lastName email mobile")
        .populate("campaignId", "title status")
        .lean() as any) as ITransaction[];

      const total = await Transaction.countDocuments(query);

      return { transactions, total };
    } catch (error: any) {
      throw new ApiError(500, `Failed to fetch transactions: ${error.message}`);
    }
  }

  /**
   * Cancel transaction
   */
  static async cancelTransaction(transactionId: string, reason?: string): Promise<ITransaction | null> {
    try {
      return await this.updateTransactionStatus(
        transactionId,
        "cancelled",
        reason ? { notes: reason } : undefined
      );
    } catch (error: any) {
      throw error;
    }
  }

  /**
   * Create transaction immediately after payment
   */
  static async createPaymentTransaction(paymentData: {
    userId: string | mongoose.Types.ObjectId;
    campaignId?: string | mongoose.Types.ObjectId;
    shoutoutId?: string | mongoose.Types.ObjectId;
    amount: number;
    type: TransactionType;
    source: TransactionSource;
    paymentMethod: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    breakdown?: any;
  }): Promise<ITransaction> {
    return this.createTransaction({
      userId: new mongoose.Types.ObjectId(paymentData.userId),
      campaignId: paymentData.campaignId
        ? new mongoose.Types.ObjectId(paymentData.campaignId)
        : undefined,
      shoutoutId: paymentData.shoutoutId
        ? new mongoose.Types.ObjectId(paymentData.shoutoutId)
        : undefined,
      amount: paymentData.amount,
      type: paymentData.type,
      source: paymentData.source,
      paymentMethod: paymentData.paymentMethod,
      razorpayOrderId: paymentData.razorpayOrderId,
      razorpayPaymentId: paymentData.razorpayPaymentId,
      breakdown: paymentData.breakdown,
      status: "pending",
    });
  }
}
