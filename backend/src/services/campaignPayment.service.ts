import mongoose from "mongoose";
import { Campaign } from "../modals/campaign.model";
import ApiError from "../utils/ApiError";
import { CampaignPaymentOrder } from "../modals/campaignPaymentOrder.model";
import { CampaignPaymentTransaction } from "../modals/campaignPaymentTransaction.model";
import { User } from "../modals/user.model";
import Wallet from "../modals/wallet.model";
import { PlatformPricingSettingsService } from "./platformPricingSettings.service";
import { RewardService } from "./reward.service";
import {
  TransactionSource,
  TransactionType,
} from "../modals/rewardTransaction.model";

export class CampaignPaymentService {
  /**
   * Create COMMISSION payment order when campaign is created
   * 
   * PAYMENT FLOW (NEW):
   * Step 1: Campaign creation → Creator pays COMMISSION (10% of budget)
   * Step 2: First acceptor accepted → Creator pays BUDGET
   * Step 3: Additional acceptors → No payment, budget already paid
   * Step 4: Delivery approved → Budget split among acceptors
   */
  static async createCommissionPaymentOrder(
    campaignId: mongoose.Types.ObjectId,
    creatorId: mongoose.Types.ObjectId,
    budgetForAcceptors: number, // This is what acceptors will receive
    maxAcceptors: number,
  ) {
    let coinDiscountCoins = 0;
    try {
      // Calculate admin commission based on type
      const settings = PlatformPricingSettingsService.getSnapshot();
      const commissionBreakdown =
        PlatformPricingSettingsService.calculateCampaignCommission(
          budgetForAcceptors
        );
      const commissionType = settings.campaign.feeMode;
      const commissionValue = settings.campaign.feeValue;
      const adminCommissionAmount = commissionBreakdown.platformFee;
      const adminGstBreakdown =
        PlatformPricingSettingsService.calculateGstBreakdown(adminCommissionAmount);
      const adminGstAmount = adminGstBreakdown.gstAmount;
      const adminGstPercentage = adminGstBreakdown.gstPercentage;
      const wallet = await RewardService.getOrCreateWallet(creatorId);
      const coinRate = settings.spin.coinToMoneyRate;
      
      // Calculate max coins that can be used to cover commission
      const maxCoinsToApply =
        coinRate > 0 ? Math.floor(adminGstBreakdown.totalAmount / coinRate) : 0;
      coinDiscountCoins = Math.min(
        Number((wallet as any).spinCredits || 0),
        maxCoinsToApply,
      );
      const coinDiscountAmount = Number(
        (coinDiscountCoins * coinRate).toFixed(2),
      );

      // Creator must pay: commission - coins discount
      const commissionAfterCoins = Number(
        (adminGstBreakdown.totalAmount - coinDiscountAmount).toFixed(2),
      );

      if (coinDiscountCoins > 0) {
        await RewardService.adjustBalance(
          {
            userId: creatorId,
            coins: -coinDiscountCoins,
            type: TransactionType.SPEND,
            source: TransactionSource.CHECKOUT_CAMPAIGN,
            bucket: "spin",
            referenceId: campaignId.toString(),
            metadata: {
              campaignId: campaignId.toString(),
              paymentType: "commission",
              adminCommissionAmount,
              coinDiscountCoins,
              coinDiscountAmount,
              currency: settings.currency,
            },
            idempotencyKey: `checkout:campaign:${campaignId.toString()}:commission:debit`,
          },
          undefined,
        );
      }

      const paymentOrderModel = CampaignPaymentOrder as any;
      const paymentTransactionModel = CampaignPaymentTransaction as any;

      // Create payment order for COMMISSION ONLY
      const paymentOrder = await paymentOrderModel.create({
        campaignId,
        creatorId,
        totalAmount: commissionAfterCoins, // What creator must pay for commission
        budgetForAcceptors: 0, // No budget included in commission payment
        adminCommissionType: commissionType,
        adminCommissionValue: commissionValue,
        adminCommissionAmount, // Full commission amount
        gstPercentage: adminGstPercentage,
        gstAmount: adminGstAmount,
        acceptorShareAmount: 0, // No acceptors paid in this order
        currency: settings.currency,
        coinDiscountCoins,
        coinDiscountAmount,
        coinDiscountStatus: coinDiscountCoins > 0 ? "applied" : "none",
        maxAcceptors: Math.max(1, Math.floor(maxAcceptors) || 1),
        acceptedAcceptorsCount: 0,
        acceptorPaymentEach: 0,
        paymentType: "commission", // NEW: Mark this as commission payment
        status: "pending", // Commission payment is pending until creator pays
        notes: "Platform fee for campaign creation",
      });

      // Create admin commission transaction
      await paymentTransactionModel.create({
        paymentOrderId: paymentOrder._id,
        campaignId,
        transactionType: "admin_commission",
        recipientId: new mongoose.Types.ObjectId("0".repeat(24)), // Placeholder for admin
        recipientType: "admin",
        amount: adminCommissionAmount,
        currency: settings.currency,
        status: "pending",
        creatorId,
        breakdown: {
          baseAmount: adminCommissionAmount,
          platformFee: adminCommissionAmount,
          gstPercentage: adminGstPercentage,
          gstAmount: adminGstAmount,
          tax: adminGstAmount,
          totalAmount: adminGstBreakdown.totalAmount,
        },
      });

      return paymentOrder;
    } catch (error) {
      if (coinDiscountCoins > 0) {
        try {
          const settings = PlatformPricingSettingsService.getSnapshot();
          const coinRate = settings.spin.coinToMoneyRate;
          await RewardService.adjustBalance(
            {
              userId: creatorId,
              coins: coinDiscountCoins,
              type: TransactionType.REFUND,
              source: TransactionSource.CHECKOUT_REFUND,
              bucket: "spin",
              referenceId: campaignId.toString(),
              metadata: {
                campaignId: campaignId.toString(),
                reason: "commission_payment_failed",
                coinDiscountCoins,
                coinDiscountAmount: Number(
                  (coinDiscountCoins * coinRate).toFixed(2),
                ),
              },
              idempotencyKey: `checkout:campaign:${campaignId.toString()}:commission:refund`,
            },
            undefined,
          );
        } catch {
          // Swallow refund failures
        }
      }
      throw error;
    }
  }

  /**
   * Create BUDGET payment order when first acceptor is accepted
   * This is separate from commission payment
   */
  static async createBudgetPaymentOrder(
    campaignId: mongoose.Types.ObjectId,
    creatorId: mongoose.Types.ObjectId,
    budgetForAcceptors: number,
    maxAcceptors: number
  ) {
    let coinDiscountCoins = 0;
    try {
      const settings = PlatformPricingSettingsService.getSnapshot();
      const budgetGstBreakdown =
        PlatformPricingSettingsService.calculateGstBreakdown(budgetForAcceptors);
      const wallet = await RewardService.getOrCreateWallet(creatorId);
      const coinRate = settings.spin.coinToMoneyRate;
      
      // Calculate max coins that can be used to cover budget
      const maxCoinsToApply =
        coinRate > 0 ? Math.floor(budgetGstBreakdown.totalAmount / coinRate) : 0;
      coinDiscountCoins = Math.min(
        Number((wallet as any).spinCredits || 0),
        maxCoinsToApply,
      );
      const coinDiscountAmount = Number(
        (coinDiscountCoins * coinRate).toFixed(2),
      );

      // Creator must pay: budget - coins discount
      const budgetAfterCoins = Number(
        (budgetGstBreakdown.totalAmount - coinDiscountAmount).toFixed(2),
      );

      if (coinDiscountCoins > 0) {
        await RewardService.adjustBalance(
          {
            userId: creatorId,
            coins: -coinDiscountCoins,
            type: TransactionType.SPEND,
            source: TransactionSource.CHECKOUT_CAMPAIGN,
            bucket: "spin",
            referenceId: campaignId.toString(),
            metadata: {
              campaignId: campaignId.toString(),
              paymentType: "budget",
              budgetForAcceptors,
              coinDiscountCoins,
              coinDiscountAmount,
              currency: settings.currency,
            },
            idempotencyKey: `checkout:campaign:${campaignId.toString()}:budget:debit`,
          },
          undefined,
        );
      }

      const paymentOrderModel = CampaignPaymentOrder as any;

      // Create payment order for BUDGET ONLY
      const paymentOrder = await paymentOrderModel.create({
        campaignId,
        creatorId,
        totalAmount: budgetAfterCoins, // What creator must pay for budget
        budgetForAcceptors, // Full budget for acceptors
        adminCommissionType: settings.campaign.feeMode,
        adminCommissionValue: settings.campaign.feeValue,
        adminCommissionAmount: 0, // No commission in this order (already paid)
        gstPercentage: budgetGstBreakdown.gstPercentage,
        gstAmount: budgetGstBreakdown.gstAmount,
        acceptorShareAmount: budgetForAcceptors, // Full budget goes to acceptors
        currency: settings.currency,
        coinDiscountCoins,
        coinDiscountAmount,
        coinDiscountStatus: coinDiscountCoins > 0 ? "applied" : "none",
        maxAcceptors,
        acceptedAcceptorsCount: 0,
        acceptorPaymentEach: 0,
        paymentType: "budget", // NEW: Mark this as budget payment
        status: "pending", // Budget payment is pending until creator pays
        notes: "Campaign budget",
      });

      return paymentOrder;
    } catch (error) {
      if (coinDiscountCoins > 0) {
        try {
          const settings = PlatformPricingSettingsService.getSnapshot();
          const coinRate = settings.spin.coinToMoneyRate;
          await RewardService.adjustBalance(
            {
              userId: creatorId,
              coins: coinDiscountCoins,
              type: TransactionType.REFUND,
              source: TransactionSource.CHECKOUT_REFUND,
              bucket: "spin",
              referenceId: campaignId.toString(),
              metadata: {
                campaignId: campaignId.toString(),
                reason: "budget_payment_failed",
                coinDiscountCoins,
                coinDiscountAmount: Number(
                  (coinDiscountCoins * coinRate).toFixed(2),
                ),
              },
              idempotencyKey: `checkout:campaign:${campaignId.toString()}:budget:refund`,
            },
            undefined,
          );
        } catch {
          // Swallow refund failures
        }
      }
      throw error;
    }
  }

  /**
   * OLD METHOD - kept for backward compatibility
   * Deprecated: Use createCommissionPaymentOrder and createBudgetPaymentOrder instead
   */
  static async createPaymentOrder(
    campaignId: mongoose.Types.ObjectId,
    creatorId: mongoose.Types.ObjectId,
    budgetForAcceptors: number, // This is what acceptors will receive
    maxAcceptors: number
  ) {
    let coinDiscountCoins = 0;
    try {
      // Calculate admin commission based on type
      const settings = PlatformPricingSettingsService.getSnapshot();
      const commissionBreakdown =
        PlatformPricingSettingsService.calculateCampaignCommission(
          budgetForAcceptors
        );
      const commissionType = settings.campaign.feeMode;
      const commissionValue = settings.campaign.feeValue;
      const adminCommissionAmount = commissionBreakdown.platformFee;
      const adminGstBreakdown =
        PlatformPricingSettingsService.calculateGstBreakdown(adminCommissionAmount);
      const adminGstAmount = adminGstBreakdown.gstAmount;
      const adminGstPercentage = adminGstBreakdown.gstPercentage;
      const budgetGstBreakdown =
        PlatformPricingSettingsService.calculateGstBreakdown(budgetForAcceptors);
      const wallet = await RewardService.getOrCreateWallet(creatorId);
      const coinRate = settings.spin.coinToMoneyRate;
      const maxCoinsToApply =
        coinRate > 0
          ? Math.floor(
              (adminGstBreakdown.totalAmount + budgetGstBreakdown.totalAmount) /
                coinRate,
            )
          : 0;
      coinDiscountCoins = Math.min(
        Number((wallet as any).spinCredits || 0),
        maxCoinsToApply,
      );
      const coinDiscountAmount = Number(
        (coinDiscountCoins * coinRate).toFixed(2),
      );

      // Creator must pay: budget + commission
      const totalCreatorMustPay = Number(
        (
          adminGstBreakdown.totalAmount +
          budgetGstBreakdown.totalAmount -
          coinDiscountAmount
        ).toFixed(2),
      );

      if (coinDiscountCoins > 0) {
        await RewardService.adjustBalance(
          {
            userId: creatorId,
            coins: -coinDiscountCoins,
            type: TransactionType.SPEND,
            source: TransactionSource.CHECKOUT_CAMPAIGN,
            bucket: "spin",
            referenceId: campaignId.toString(),
            metadata: {
              campaignId: campaignId.toString(),
              budgetForAcceptors,
              adminCommissionAmount,
              coinDiscountCoins,
              coinDiscountAmount,
              currency: settings.currency,
            },
            idempotencyKey: `checkout:campaign:${campaignId.toString()}:debit`,
          },
          undefined,
        );
      }

      const paymentOrderModel = CampaignPaymentOrder as any;
      const paymentTransactionModel = CampaignPaymentTransaction as any;

      const paymentOrder = await paymentOrderModel.create({
        campaignId,
        creatorId,
        totalAmount: totalCreatorMustPay, // What creator must pay (budget + commission)
        budgetForAcceptors, // The full budget goes to acceptors
        adminCommissionType: commissionType,
        adminCommissionValue: commissionValue,
        adminCommissionAmount, // Commission ON TOP
        gstPercentage: Number(
          Math.max(adminGstPercentage, budgetGstBreakdown.gstPercentage).toFixed(2),
        ),
        gstAmount: Number((adminGstAmount + budgetGstBreakdown.gstAmount).toFixed(2)),
        acceptorShareAmount: budgetForAcceptors, // ✅ Full budget for acceptors
        currency: settings.currency,
        coinDiscountCoins,
        coinDiscountAmount,
        coinDiscountStatus: coinDiscountCoins > 0 ? "applied" : "none",
        maxAcceptors,
        acceptedAcceptorsCount: 0,
        acceptorPaymentEach: 0,
        status: "received", // ✅ Marked as received immediately (creator paid during campaign creation)
        paymentReceivedDate: new Date(), // ✅ Set payment received date
      });

      // Create admin commission transaction
      await paymentTransactionModel.create({
        paymentOrderId: paymentOrder._id,
        campaignId,
        transactionType: "admin_commission",
        recipientId: new mongoose.Types.ObjectId("0".repeat(24)), // Placeholder for admin
        recipientType: "admin",
        amount: adminCommissionAmount,
        currency: settings.currency,
        status: "pending", // Admin commission will be marked completed when approved
        creatorId,
        breakdown: {
          baseAmount: adminCommissionAmount,
          platformFee: adminCommissionAmount,
          gstPercentage: adminGstPercentage,
          gstAmount: adminGstAmount,
          tax: adminGstAmount,
          totalAmount: adminGstBreakdown.totalAmount,
        },
      });

      return paymentOrder;
    } catch (error) {
      if (coinDiscountCoins > 0) {
        try {
          const settings = PlatformPricingSettingsService.getSnapshot();
          const coinRate = settings.spin.coinToMoneyRate;
          await RewardService.adjustBalance(
            {
              userId: creatorId,
              coins: coinDiscountCoins,
              type: TransactionType.REFUND,
              source: TransactionSource.CHECKOUT_REFUND,
              bucket: "spin",
              referenceId: campaignId.toString(),
              metadata: {
                campaignId: campaignId.toString(),
                reason: "campaign_checkout_failed",
                coinDiscountCoins,
                coinDiscountAmount: Number(
                  (coinDiscountCoins * coinRate).toFixed(2),
                ),
              },
              idempotencyKey: `checkout:campaign:${campaignId.toString()}:refund`,
            },
            undefined,
          );
        } catch {
          // Swallow refund failures so the original error still surfaces.
        }
      }
      throw error;
    }
  }

  /**
   * Update acceptor count and calculate per-acceptor payment
   */
  static async updateAcceptorCount(
    paymentOrderId: mongoose.Types.ObjectId,
    acceptedAcceptorsCount: number
  ) {
    try {
      if (acceptedAcceptorsCount <= 0) {
        throw new ApiError(400, "At least 1 acceptor must be accepted");
      }

      const paymentOrder = await (CampaignPaymentOrder as any).findById(paymentOrderId);
      if (!paymentOrder) {
        throw new ApiError(404, "Payment order not found");
      }

      // Get the campaign to fetch perAcceptorAmount
      const campaign = await (Campaign as any).findOne({
        _id: paymentOrder.campaignId,
      });
      if (!campaign) {
        throw new ApiError(404, "Campaign not found");
      }

      // Use perAcceptorAmount from campaign instead of dividing
      const acceptorPaymentEach = campaign.perAcceptorAmount || 0;

      paymentOrder.acceptedAcceptorsCount = acceptedAcceptorsCount;
      paymentOrder.acceptorPaymentEach = acceptorPaymentEach;
      await paymentOrder.save();

      return paymentOrder;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Distribute payments to acceptors after creator approves delivery
   * Called when creator confirms delivery
   * Payment should already be in "received" status from campaign creation
   */
  static async distributePaymentsToAcceptors(
    campaignId: mongoose.Types.ObjectId,
    creatorId: mongoose.Types.ObjectId
  ) {
    try {
      const campaign = await Campaign.findById(campaignId);
      if (!campaign) {
        throw new ApiError(404, "Campaign not found");
      }

      // Find payment order
      const paymentOrder = await CampaignPaymentOrder.findOne({
        campaignId,
        creatorId,
      });

      if (!paymentOrder) {
        throw new ApiError(404, "Payment order not found for this campaign");
      }

      // Payment should already be in "received" status
      // This check ensures creator has already paid during campaign creation
      if (paymentOrder.status !== "received") {
        throw new ApiError(
          400,
          `Cannot distribute payments. Payment status is ${paymentOrder.status}. Creator must have already paid during campaign creation.`
        );
      }

      // Get accepted acceptors
      const acceptedAcceptors = (campaign.acceptors || []).filter(
        (acc: any) => acc.acceptanceStatus === "accepted"
      );

      if (acceptedAcceptors.length === 0) {
        throw new ApiError(400, "No accepted acceptors to distribute payment to");
      }

      // Delete any previous acceptor payment transactions to avoid duplicates
      await CampaignPaymentTransaction.deleteMany({
        paymentOrderId: paymentOrder._id,
        transactionType: "acceptor_payment",
      });

      // Update acceptor count and per-acceptor payment
      await this.updateAcceptorCount(
        paymentOrder._id,
        acceptedAcceptors.length
      );

      // Fetch updated payment order with recalculated amounts
      const updatedPaymentOrder = await CampaignPaymentOrder.findById(
        paymentOrder._id
      );
      if (!updatedPaymentOrder) {
        throw new ApiError(404, "Payment order not found after update");
      }

      // Create transaction for each acceptor and credit their wallet
      const transactionIds: mongoose.Types.ObjectId[] = [];

      for (const acceptor of acceptedAcceptors) {
        // Create payment transaction with updated payment amount
        const transaction = await CampaignPaymentTransaction.create({
          paymentOrderId: updatedPaymentOrder._id,
          campaignId,
          transactionType: "acceptor_payment",
          recipientId: acceptor.acceptorId,
          recipientType: "acceptor",
          amount: updatedPaymentOrder.acceptorPaymentEach,
          currency: updatedPaymentOrder.currency,
          status: "completed",
          creatorId,
          acceptorId: acceptor.acceptorId,
          deliveryApprovedAt: new Date(),
        });

        transactionIds.push(transaction._id);

        // Credit acceptor's wallet with payment amount
        await this.creditAcceptorWallet(
          acceptor.acceptorId,
          updatedPaymentOrder.acceptorPaymentEach,
          campaignId,
          transaction._id
        );
      }

      // Update payment order status
      updatedPaymentOrder.status = "distributed";
      updatedPaymentOrder.distributionDate = new Date();
      updatedPaymentOrder.transactionIds = transactionIds;
      await updatedPaymentOrder.save();

      return {
        paymentOrder: updatedPaymentOrder,
        distributedAcceptors: acceptedAcceptors.length,
        amountPerAcceptor: updatedPaymentOrder.acceptorPaymentEach,
        totalDistributed: updatedPaymentOrder.acceptorShareAmount,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Credit acceptor's wallet with payment amount
   */
  private static async creditAcceptorWallet(
    acceptorId: mongoose.Types.ObjectId,
    amount: number,
    campaignId: mongoose.Types.ObjectId,
    transactionId: mongoose.Types.ObjectId
  ) {
    try {
      // Get or create wallet for the acceptor
      let wallet = await Wallet.findOne({ userId: acceptorId });

      if (!wallet) {
        // Create new wallet if it doesn't exist
        wallet = await Wallet.create({
          userId: acceptorId,
          balance: amount,
          coins: 0,
          transactions: [
            {
              type: "credit",
              source: "campaign_payment",
              amount: amount,
              currency: "INR",
              meta: {
                campaignId: campaignId.toString(),
                transactionId: transactionId.toString(),
              },
              createdAt: new Date(),
            },
          ],
        });
      } else {
        // Update existing wallet - add to balance and transaction history
        wallet.balance = (wallet.balance || 0) + amount;
        wallet.transactions.push({
          type: "credit",
          source: "campaign_payment",
          amount: amount,
          currency: "INR",
          meta: {
            campaignId: campaignId.toString(),
            transactionId: transactionId.toString(),
          },
          createdAt: new Date(),
        });
        await wallet.save();
      }

      return wallet;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment details for a campaign
   */
  static async getCampaignPaymentDetails(campaignId: mongoose.Types.ObjectId) {
    try {
      const paymentOrder = await CampaignPaymentOrder.findOne({
        campaignId,
      }).lean();

      if (!paymentOrder) {
        return null;
      }

      const transactions = await CampaignPaymentTransaction.find({
        paymentOrderId: (paymentOrder as any)._id,
      }).lean();

      return {
        order: paymentOrder,
        transactions,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment history for a creator
   */
  static async getCreatorPaymentHistory(creatorId: mongoose.Types.ObjectId) {
    try {
      const orders = await CampaignPaymentOrder.find({
        creatorId,
      })
        .populate("campaignId", "name status")
        .sort({ createdAt: -1 })
        .lean();

      return orders;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment history for an acceptor
   */
  static async getAcceptorPaymentHistory(acceptorId: mongoose.Types.ObjectId) {
    try {
      const transactions = await CampaignPaymentTransaction.find({
        acceptorId,
        transactionType: "acceptor_payment",
        status: "completed",
      })
        .populate("campaignId", "name")
        .sort({ createdAt: -1 })
        .lean();

      const totalEarned = transactions.reduce(
        (sum, tx) => sum + tx.amount,
        0
      );

      return {
        transactions,
        totalEarned,
      };
    } catch (error) {
      throw error;
    }
  }
}
