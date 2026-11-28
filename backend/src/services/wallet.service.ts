import mongoose from "mongoose";
import Wallet from "../modals/wallet.model";
import { RewardWallet, WalletStatus } from "../modals/rewardWallet.model";
import { RewardTransaction } from "../modals/rewardTransaction.model";
import ApiError from "../utils/ApiError";
import { PlatformPricingSettingsService } from "./platformPricingSettings.service";
import { PaymentService } from "./payment.service";

export class WalletService {
  /**
   * Get or create wallet for a user
   */
  // For money wallet
  static async getOrCreateWallet(userId: mongoose.Types.ObjectId) {
    try {
      const wallet = await Wallet.findOneAndUpdate(
        { userId },
        {
          $setOnInsert: {
            userId,
            balance: 0,
            coins: 0,
            transactions: [],
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        },
      );

      if (!wallet) {
        throw new Error("Failed to initialize wallet");
      }

      return wallet;
    } catch (error: any) {
      if (error?.code === 11000) {
        const existingWallet = await Wallet.findOne({ userId });
        if (existingWallet) {
          return existingWallet;
        }
      }

      throw error;
    }
  }

  /**
   * Convert reward coins to money (wallet amount)
   * Deducts coins from balanceCoins and adds money to balanceAmount
   */
  static async convertCoinsToMoney(
    userId: mongoose.Types.ObjectId,
    coinsToConvert: number,
  ) {
    // Validate input
    if (!coinsToConvert || coinsToConvert <= 0) {
      throw new ApiError(400, "Invalid coin amount. Must be greater than 0");
    }

    const snapshot = PlatformPricingSettingsService.getSnapshot();
    const minimumCoins = snapshot.spin.minimumCoinsToConvert;
    if (coinsToConvert < minimumCoins) {
      throw new ApiError(
        400,
        `Minimum ${minimumCoins} coins required for conversion. You have provided ${coinsToConvert}`,
      );
    }

    // Get wallet
    const wallet = await this.getOrCreateWallet(userId);

    // Check if user has enough coins
    if (wallet.coins < coinsToConvert) {
      throw new ApiError(
        400,
        `Insufficient coins. You have ${wallet.coins} coins, but trying to convert ${coinsToConvert}`,
      );
    }

    // Calculate money from coins
    const conversionRate = snapshot.spin.coinToMoneyRate;
    const amountToAdd = coinsToConvert * conversionRate;

    // Update wallet
    wallet.coins -= coinsToConvert;
    wallet.balance += amountToAdd;
    wallet.transactions.push({
      type: "credit",
      source: "coin_conversion",
      amount: amountToAdd,
      currency: "INR",
      meta: { coinsConverted: coinsToConvert, conversionRate },
      createdAt: new Date(),
    });
    await wallet.save();

    return {
      wallet,
      coinsConverted: coinsToConvert,
      amountReceived: amountToAdd,
      newCoinBalance: wallet.coins,
      newMoneyBalance: wallet.balance,
      conversionRate,
      currency: snapshot.currency,
    };
  }

  /**
   * Get wallet details for a user
   */
  static async getWalletDetails(userId: mongoose.Types.ObjectId) {
    const wallet = await this.getOrCreateWallet(userId);
    return {
      balance: wallet.balance,
      coins: wallet.coins,
      conversionRate: PlatformPricingSettingsService.getSnapshot().spin.coinToMoneyRate,
      transactions: wallet.transactions.slice(-10),
      currency: "INR",
    };
  }

  /**
   * Get conversion history for a user
   */
  static async getConversionHistory(userId: mongoose.Types.ObjectId) {
    const wallet = await this.getOrCreateWallet(userId);
    // Filter conversion transactions
    const conversions = wallet.transactions.filter((tx) => tx.source === "coin_conversion");
    return {
      history: conversions.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()),
      totalConverted: conversions.reduce((sum, tx) => sum + (tx.meta?.coinsConverted || 0), 0),
      totalMoneyEarned: conversions.reduce((sum, tx) => sum + (tx.amount || 0), 0),
      currency: "INR",
    };
  }

  /**
   * Withdraw money from wallet (placeholder for withdrawal logic)
   * This can be extended to integrate with payment gateways
   */
  static async withdrawMoney(
    userId: mongoose.Types.ObjectId,
    amountToWithdraw: number,
  ) {
    const result = await PaymentService.createWithdrawalRequest(
      userId,
      amountToWithdraw,
      { method: "bank" },
    );

    return {
      amountWithdrawn: result.payout.amount,
      remainingBalance: result.wallet.balance,
      currency: "INR",
      request: result.payout,
      message:
        "Withdrawal request created successfully. It is now in progress.",
    };
  }

  /**
   * Get wallet summary (used for dashboard)
   */
  static async getWalletSummary(userId: mongoose.Types.ObjectId) {
    const wallet = await this.getOrCreateWallet(userId);
    return {
      balance: wallet.balance,
      coins: wallet.coins,
      currency: "INR",
      transactions: wallet.transactions.slice(-10),
    };
  }

  /**
   * Get complete transaction history (coins earn/spend + conversions)
   */
  static async getTransactionHistory(
    userId: mongoose.Types.ObjectId,
    limit: number = 50,
    offset: number = 0,
  ) {
    const wallet = await this.getOrCreateWallet(userId);
    const total = wallet.transactions.length;
    return {
      history: wallet.transactions.slice(offset, offset + limit),
      totals: {
        currentBalance: wallet.balance,
        currentCoins: wallet.coins,
      },
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
      currency: "INR",
    };
  }

  private static getTransactionDescription(
    type: string,
    source: string,
  ): string {
    const descriptions: Record<string, string> = {
      earn_spin: "Earned spin credits",
      earn_trivia: "Earned coins from trivia",
      earn_mini_game: "Earned coins from mini game",
      earn_voucher_redeem: "Earned coins from voucher",
      earn_manual: "Manually added coins",
      earn_referral_signup: "Earned referral bonus",
      earn_checkout_shoutout: "Applied spin credits to shoutout checkout",
      earn_checkout_campaign: "Applied spin credits to campaign checkout",
      spend_spin: "Spent coins on spin",
      spend_trivia: "Spent coins on trivia",
      spend_mini_game: "Spent coins on mini game",
      spend_voucher_redeem: "Spent coins on voucher",
      spend_manual: "Manually deducted coins",
      spend_checkout_shoutout: "Spent spin credits on shoutout checkout",
      spend_checkout_campaign: "Spent spin credits on campaign checkout",
      spend_profile_unlock: "Spent coins to unlock a profile",
      refund_checkout_refund: "Refunded spin credits",
      adjust_checkout_refund: "Refunded spin credits",
      adjust: "Adjusted coin balance",
      refund: "Refunded coins",
    };
    return descriptions[`${type}_${source}`] || `${type} - ${source}`;
  }
}
