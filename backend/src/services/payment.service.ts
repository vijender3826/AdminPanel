import mongoose from "mongoose";
import ApiError from "../utils/ApiError";
import Wallet from "../modals/wallet.model";
import { User } from "../modals/user.model";
import PayoutRequest, { PayoutStatus } from "../modals/payoutRequest.model";

export class PaymentService {
  static async getOrCreateWallet(
    userId: mongoose.Types.ObjectId,
    session?: mongoose.ClientSession
  ) {
    let wallet = await Wallet.findOne({ userId }).session(session || null);
    if (!wallet) {
      wallet = await Wallet.create(
        [{ userId, balance: 0, coins: 0, transactions: [] }],
        { session }
      ).then((r) => r[0]);
    }
    if (!wallet) throw new ApiError(500, "Unable to initialize wallet");
    return wallet;
  }

  static async adjustBalance(
    params: {
      userId: mongoose.Types.ObjectId;
      amount: number;
      type: "credit" | "debit";
      source?: string;
      currency?: string;
      meta?: Record<string, any>;
    },
    session?: mongoose.ClientSession
  ) {
    const {
      userId,
      amount,
      type,
      source = "system",
      currency = "INR",
      meta,
    } = params;
    const ownsSession = !session;
    const appliedSession = session || (await mongoose.startSession());

    try {
      if (ownsSession) appliedSession.startTransaction();
      const wallet = await PaymentService.getOrCreateWallet(
        userId,
        appliedSession
      );

      const delta = type === "credit" ? amount : -amount;
      const newBalance = wallet.balance + delta;
      if (newBalance < 0) throw new ApiError(400, "Insufficient balance");

      wallet.balance = newBalance;
      wallet.transactions.push({
        type,
        amount,
        source,
        currency,
        meta,
        createdAt: new Date(),
      });
      await wallet.save({ session: appliedSession });

      if (ownsSession) await appliedSession.commitTransaction();
      return wallet;
    } catch (err) {
      if (ownsSession) await appliedSession.abortTransaction();
      throw err;
    } finally {
      if (ownsSession) appliedSession.endSession();
    }
  }

  static async createPayoutRequest(
    userId: mongoose.Types.ObjectId,
    amount: number,
    meta?: Record<string, any>
  ) {
    const result = await PaymentService.createWithdrawalRequest(
      userId,
      amount,
      meta
    );
    return result.payout;
  }

  static async updatePayoutStatus(
    payoutId: string,
    status: PayoutStatus,
    notes?: string,
    extra?: {
      destination?: string;
      method?: "razorpay" | "stripe" | "bank";
      paymentReference?: string;
      transactionId?: string;
      processedBy?: mongoose.Types.ObjectId;
    }
  ) {
    const payout = await PayoutRequest.findById(payoutId);
    if (!payout) throw new ApiError(404, "Payout request not found");

    const previousStatus = payout.status;
    const nextStatus = String(status).toLowerCase() as PayoutStatus;
    const terminalStatuses: PayoutStatus[] = ["completed", "rejected"];
    const activeStatuses: PayoutStatus[] = ["in_progress", "pending", "approved"];

    if (!["in_progress", "pending", "approved", "completed", "rejected"].includes(nextStatus)) {
      throw new ApiError(400, "Invalid payout status");
    }

    if (notes) payout.notes = notes;
    if (extra?.destination !== undefined) payout.destination = extra.destination;
    if (extra?.method !== undefined) payout.method = extra.method;
    if (extra?.paymentReference !== undefined) {
      payout.paymentReference = extra.paymentReference;
    }
    if (extra?.transactionId !== undefined) {
      payout.transactionId = extra.transactionId;
    }
    if (extra?.processedBy !== undefined) {
      payout.processedBy = extra.processedBy;
    }
    payout.status = nextStatus;
    if (terminalStatuses.includes(nextStatus)) {
      payout.processedAt = new Date();
    }

    const shouldRefund =
      nextStatus === "rejected" && activeStatuses.includes(previousStatus as PayoutStatus);

    if (shouldRefund) {
      const session = await mongoose.startSession();
      try {
        session.startTransaction();
        const wallet = await PaymentService.getOrCreateWallet(
          payout.userId as mongoose.Types.ObjectId,
          session
        );
        wallet.balance += payout.amount;
        wallet.transactions.push({
          type: "credit",
          source: "withdrawal_refund",
          amount: payout.amount,
          currency: payout.currency || "INR",
          meta: { payoutRequestId: payout._id?.toString?.() },
          createdAt: new Date(),
        });
        await wallet.save({ session });
        await payout.save({ session });
        await session.commitTransaction();
      } catch (error) {
        await session.abortTransaction();
        throw error;
      } finally {
        session.endSession();
      }
      return payout;
    }

    await payout.save();
    return payout;
  }

  static async createWithdrawalRequest(
    userId: mongoose.Types.ObjectId,
    amount: number,
    meta?: Record<string, any>
  ) {
    const normalizedAmount = Number(amount);
    if (!normalizedAmount || normalizedAmount < 500) { // miniumum withdrawal amount is 500
      throw new ApiError(400, "Minimum withdrawal amount is 500");
    }

    const session = await mongoose.startSession();
    try {
      session.startTransaction();

      const activeRequest = await PayoutRequest.findOne({
        userId,
        status: { $in: ["in_progress", "pending", "approved"] },
      }).session(session);

      if (activeRequest) {
        throw new ApiError(400, "You already have an active withdrawal request");
      }

      const wallet = await PaymentService.getOrCreateWallet(userId, session);
      if (wallet.balance < normalizedAmount) {
        throw new ApiError(400, "Insufficient balance");
      }

      const user = await User.findById(userId)
        .select("firstName lastName email mobile bankDetails")
        .lean();

      const payout = await PayoutRequest.create(
        [
          {
            userId,
            amount: normalizedAmount,
            currency: "INR",
            status: "in_progress" as PayoutStatus,
            meta: {
              ...meta,
              userSnapshot: user
                ? {
                    name: [user.firstName, user.lastName].filter(Boolean).join(" "),
                    email: user.email,
                    mobile: user.mobile,
                    bankDetails: user.bankDetails || {},
                  }
                : undefined,
            },
          },
        ],
        { session }
      ).then((result) => result[0]);

      wallet.balance -= normalizedAmount;
      wallet.transactions.push({
        type: "debit",
        source: "withdrawal_request",
        amount: normalizedAmount,
        currency: "INR",
        meta: { ...meta, payoutRequestId: payout._id?.toString?.() },
        createdAt: new Date(),
      });
      await wallet.save({ session });

      await session.commitTransaction();

      return {
        payout,
        wallet,
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  static async getWithdrawalRequests(userId: mongoose.Types.ObjectId) {
    return PayoutRequest.find({ userId })
      .sort({ createdAt: -1 })
      .lean();
  }

  static async getLatestWithdrawalRequest(userId: mongoose.Types.ObjectId) {
    return PayoutRequest.findOne({ userId })
      .sort({ createdAt: -1 })
      .lean();
  }

  static async getCurrentWithdrawalRequest(userId: mongoose.Types.ObjectId) {
    const activeRequest = await PayoutRequest.findOne({
      userId,
      status: { $in: ["in_progress", "pending", "approved"] },
    })
      .sort({ createdAt: -1 })
      .lean();

    if (activeRequest) {
      return activeRequest;
    }

    return PaymentService.getLatestWithdrawalRequest(userId);
  }
}
