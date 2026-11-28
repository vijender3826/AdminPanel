import mongoose from "mongoose";
import ApiError from "../utils/ApiError";
import {
  RewardWallet,
  WalletStatus,
} from "../modals/rewardWallet.model";
import {
  RewardTransaction,
  TransactionSource,
  TransactionType,
} from "../modals/rewardTransaction.model";

export class RewardService {
  static async getOrCreateWallet(
    userId: mongoose.Types.ObjectId,
    session?: mongoose.ClientSession
  ) {
    let wallet = await RewardWallet.findOne({ user: userId }).session(
      session || null
    );
    if (!wallet) {
      wallet = await RewardWallet.create(
        [
          {
            user: userId,
            balanceCoins: 0,
            spinCredits: 0,
            lifetimeEarned: 0,
            lifetimeRedeemed: 0,
            lifetimeSpinEarned: 0,
            lifetimeSpinRedeemed: 0,
            status: WalletStatus.ACTIVE,
          },
        ],
        { session }
      ).then((r) => r[0]);
    }
    return wallet;
  }

  static async adjustBalance(
    params: {
      userId: mongoose.Types.ObjectId;
      coins: number;
      type: TransactionType;
      source: TransactionSource;
      referenceId?: string;
      metadata?: Record<string, any>;
      idempotencyKey?: string;
      bucket?: "cash" | "spin";
    },
    session?: mongoose.ClientSession
  ) {
    const {
      userId,
      coins,
      type,
      source,
      referenceId,
      metadata,
      idempotencyKey,
      bucket = "cash",
    } = params;

    if (idempotencyKey) {
      const existingTransaction = await RewardTransaction.findOne({
        user: userId,
        idempotencyKey,
      }).session(session || null);

      if (existingTransaction) {
        const wallet = await RewardService.getOrCreateWallet(userId, session);
        if (existingTransaction.coins !== coins) {
          throw new ApiError(
            409,
            "Idempotency key already used with different transaction data",
          );
        }
        return { wallet, transaction: existingTransaction };
      }
    }

    const appliedSession =
      session || (await mongoose.startSession({ defaultTransactionOptions: { writeConcern: { w: "majority" } } }));

    const ownsSession = !session;
    try {
      if (ownsSession) appliedSession.startTransaction();

      const wallet = await RewardService.getOrCreateWallet(userId, appliedSession);
      if (wallet.status !== WalletStatus.ACTIVE)
        throw new ApiError(403, "Wallet is suspended");

      const isSpinBucket = bucket === "spin";
      const currentBalance = isSpinBucket
        ? Number((wallet as any).spinCredits || 0)
        : Number(wallet.balanceCoins || 0);
      const newBalance = currentBalance + coins;
      if (newBalance < 0) throw new ApiError(400, "Insufficient coins");


      if (isSpinBucket) {
        (wallet as any).spinCredits = newBalance;
        if (coins > 0) {
          (wallet as any).lifetimeSpinEarned =
            Number((wallet as any).lifetimeSpinEarned || 0) + coins;
        }
        if (coins < 0) {
          (wallet as any).lifetimeSpinRedeemed =
            Number((wallet as any).lifetimeSpinRedeemed || 0) + Math.abs(coins);
        }

        // --- SYNC SPIN COINS TO WALLET COINS ---
        // Only add to wallet coins if coins > 0
        if (coins > 0) {
          const Wallet = require("../modals/wallet.model").default;
          let mainWallet = await Wallet.findOne({ userId });
          if (!mainWallet) {
            mainWallet = await Wallet.create({ userId, balance: 0, coins: 0, transactions: [] });
          }
          mainWallet.coins += coins;
          mainWallet.transactions.push({
            type: "credit",
            source: "spin",
            amount: coins,
            currency: "INR",
            meta: { syncedFrom: "spinCredits" },
            createdAt: new Date(),
          });
          await mainWallet.save({ session: appliedSession });
        }
      } else {
        wallet.balanceCoins = newBalance;
        if (coins > 0) wallet.lifetimeEarned += coins;
        if (coins < 0) wallet.lifetimeRedeemed += Math.abs(coins);
      }
      await wallet.save({ session: appliedSession });

      const tx = await RewardTransaction.create(
        [
          {
            user: userId,
            type,
            source,
            coins,
            referenceId,
            metadata,
            balanceAfter: newBalance,
            ...(idempotencyKey ? { idempotencyKey } : {}),
          },
        ],
        { session: appliedSession }
      ).then((r) => r[0]);

      if (ownsSession) await appliedSession.commitTransaction();
      return { wallet, transaction: tx };
    } catch (err) {
      const isDuplicateIdempotencyKey =
        idempotencyKey &&
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as any).code === 11000;

      if (ownsSession) await appliedSession.abortTransaction();

      if (isDuplicateIdempotencyKey) {
        const existingTransaction = await RewardTransaction.findOne({
          user: userId,
          idempotencyKey,
        });
        if (existingTransaction) {
          const wallet = await RewardService.getOrCreateWallet(userId);
          if (existingTransaction.coins !== coins) {
            throw new ApiError(
              409,
              "Idempotency key already used with different transaction data",
            );
          }
          return { wallet, transaction: existingTransaction };
        }
      }

      throw err;
    } finally {
      if (ownsSession) appliedSession.endSession();
    }
  }

  static async spendCoins(
    params: {
      userId: mongoose.Types.ObjectId;
      coins: number;
      source: TransactionSource;
      referenceId?: string;
      metadata?: Record<string, any>;
      idempotencyKey?: string;
    },
    session?: mongoose.ClientSession,
  ) {
    const {
      userId,
      coins,
      source,
      referenceId,
      metadata,
      idempotencyKey,
    } = params;

    const spendCoins = Math.max(0, Math.round(Number(coins) || 0));
    if (!Number.isFinite(spendCoins) || spendCoins <= 0) {
      throw new ApiError(400, "Invalid coin amount. Must be greater than 0");
    }

    if (idempotencyKey) {
      const existingTransaction = await RewardTransaction.findOne({
        user: userId,
        idempotencyKey,
      }).session(session || null);

      if (existingTransaction) {
        const wallet = await RewardService.getOrCreateWallet(userId, session);
        return {
          wallet,
          transaction: existingTransaction,
          alreadyProcessed: true,
        };
      }
    }

    const appliedSession =
      session ||
      (await mongoose.startSession({
        defaultTransactionOptions: { writeConcern: { w: "majority" } },
      }));

    const ownsSession = !session;
    try {
      if (ownsSession) appliedSession.startTransaction();

      const wallet = await RewardService.getOrCreateWallet(userId, appliedSession);
      if (wallet.status !== WalletStatus.ACTIVE) {
        throw new ApiError(403, "Wallet is suspended");
      }

      const balanceCoins = Number(wallet.balanceCoins || 0);
      const spinCredits = Number((wallet as any).spinCredits || 0);
      const totalAvailable = balanceCoins + spinCredits;

      if (totalAvailable < spendCoins) {
        throw new ApiError(
          400,
          `Insufficient coins. Available: ${totalAvailable}, required: ${spendCoins} (balanceCoins=${balanceCoins}, spinCredits=${spinCredits})`,
        );
      }

      const spendFromBalance = Math.min(balanceCoins, spendCoins);
      const spendFromSpin = spendCoins - spendFromBalance;

      wallet.balanceCoins = balanceCoins - spendFromBalance;
      (wallet as any).spinCredits = spinCredits - spendFromSpin;
      if (spendFromBalance > 0) {
        wallet.lifetimeRedeemed =
          Number(wallet.lifetimeRedeemed || 0) + spendFromBalance;
      }
      if (spendFromSpin > 0) {
        (wallet as any).lifetimeSpinRedeemed =
          Number((wallet as any).lifetimeSpinRedeemed || 0) + spendFromSpin;

        const MainWallet = require("../modals/wallet.model").default;
        let mainWallet = await MainWallet.findOne({ userId }).session(
          appliedSession,
        );
        if (!mainWallet) {
          mainWallet = await MainWallet.create(
            [{ userId, balance: 0, coins: 0, transactions: [] }],
            { session: appliedSession },
          ).then((r: any) => r[0]);
        }
        mainWallet.coins = Math.max(0, Number(mainWallet.coins || 0) - spendFromSpin);
        mainWallet.transactions.push({
          type: "debit",
          source: "profile_unlock",
          amount: spendFromSpin,
          currency: "INR",
          meta: {
            reason: "reward_coin_spend",
            source,
            referenceId,
          },
          createdAt: new Date(),
        });
        await mainWallet.save({ session: appliedSession });
      }

      await wallet.save({ session: appliedSession });

      const transaction = await RewardTransaction.create(
        [
          {
            user: userId,
            type: TransactionType.SPEND,
            source,
            coins: -spendCoins,
            referenceId,
            metadata: {
              ...metadata,
              spendFromBalance,
              spendFromSpin,
              balanceCoinsAfter: Number(wallet.balanceCoins || 0),
              spinCreditsAfter: Number((wallet as any).spinCredits || 0),
            },
            balanceAfter:
              Number(wallet.balanceCoins || 0) + Number((wallet as any).spinCredits || 0),
            ...(idempotencyKey ? { idempotencyKey } : {}),
          },
        ],
        { session: appliedSession },
      ).then((r) => r[0]);

      if (ownsSession) await appliedSession.commitTransaction();

      return {
        wallet,
        transaction,
        alreadyProcessed: false,
        spendFromBalance,
        spendFromSpin,
      };
    } catch (err) {
      const isDuplicateIdempotencyKey =
        idempotencyKey &&
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as any).code === 11000;

      if (ownsSession) await appliedSession.abortTransaction();

      if (isDuplicateIdempotencyKey) {
        const existingTransaction = await RewardTransaction.findOne({
          user: userId,
          idempotencyKey,
        });
        if (existingTransaction) {
          const wallet = await RewardService.getOrCreateWallet(userId);
          return {
            wallet,
            transaction: existingTransaction,
            alreadyProcessed: true,
          };
        }
      }

      throw err;
    } finally {
      if (ownsSession) appliedSession.endSession();
    }
  }
}
