import mongoose from "mongoose";
import ApiError from "../utils/ApiError";
import { RewardService } from "./reward.service";
import {
  ContentAccess,
  ContentResourceType,
  IContentAccess,
} from "../modals/contentAccess.model";
import {
  TransactionSource,
} from "../modals/rewardTransaction.model";

export class ContentAccessService {
  static async getAccess(
    userId: mongoose.Types.ObjectId,
    resourceType: ContentResourceType,
    resourceId: mongoose.Types.ObjectId,
    session?: mongoose.ClientSession
  ): Promise<IContentAccess | null> {
    return ContentAccess.findOne({
      user: userId,
      resourceType,
      resourceId,
    }).session(session || null);
  }

  static async hasAccess(
    userId: mongoose.Types.ObjectId,
    resourceType: ContentResourceType,
    resourceId: mongoose.Types.ObjectId,
    session?: mongoose.ClientSession
  ): Promise<boolean> {
    return Boolean(
      await ContentAccess.exists({
        user: userId,
        resourceType,
        resourceId,
      }).session(session || null)
    );
  }

  static async unlockResource(params: {
    userId: mongoose.Types.ObjectId;
    resourceType: ContentResourceType;
    resourceId: mongoose.Types.ObjectId;
    costCoins: number;
    metadata?: Record<string, any>;
    unlockMethod?: "wallet";
    idempotencyKey?: string;
  }) {
    const {
      userId,
      resourceType,
      resourceId,
      costCoins,
      metadata,
      unlockMethod = "wallet",
      idempotencyKey,
    } = params;

    const normalizedCost = Math.max(0, Math.round(Number(costCoins) || 0));
    if (!Number.isFinite(normalizedCost)) {
      throw new ApiError(400, "Invalid unlock cost");
    }

    const walletBefore = await RewardService.getOrCreateWallet(userId);
    const resolvedIdempotencyKey =
      idempotencyKey ||
      `profile_unlock:${String(userId)}:${resourceType}:${String(resourceId)}`;
    console.info("[ContentAccess] unlock requested", {
      userId: String(userId),
      resourceType,
      resourceId: String(resourceId),
      costCoins: normalizedCost,
      idempotencyKey: resolvedIdempotencyKey,
      balanceCoins: Number(walletBefore.balanceCoins || 0),
      spinCredits: Number((walletBefore as any).spinCredits || 0),
      totalAvailable:
        Number(walletBefore.balanceCoins || 0) + Number((walletBefore as any).spinCredits || 0),
    });

    const existingAccess = await ContentAccess.findOne({
      user: userId,
      resourceType,
      resourceId,
    }).lean();

    if (existingAccess) {
      const wallet = await RewardService.getOrCreateWallet(userId);
      return {
        alreadyUnlocked: true,
        access: existingAccess,
        wallet,
        transaction: null,
      };
    }

    const session = await mongoose.startSession({
      defaultTransactionOptions: {
        writeConcern: { w: "majority" },
      },
    });

    try {
      session.startTransaction();

      const accessExists = await ContentAccess.findOne({
        user: userId,
        resourceType,
        resourceId,
      }).session(session);
      if (accessExists) {
        const wallet = await RewardService.getOrCreateWallet(userId, session);
        await session.commitTransaction();
        return {
          alreadyUnlocked: true,
          access: accessExists,
          wallet,
          transaction: null,
        };
      }

      const walletResult = await RewardService.spendCoins(
        {
          userId,
          coins: normalizedCost,
          source: TransactionSource.PROFILE_UNLOCK,
          referenceId: String(resourceId),
          metadata: {
            ...metadata,
            resourceType,
            unlockMethod,
            costCoins: normalizedCost,
          },
          idempotencyKey: resolvedIdempotencyKey,
        },
        session
      );

      const access = await ContentAccess.create(
        [
          {
            user: userId,
            resourceType,
            resourceId,
            unlockMethod,
            costCoins: normalizedCost,
            expiresAt: null,
            metadata,
          },
        ],
        { session }
      ).then((records) => records[0]);

      await session.commitTransaction();

      console.info("[ContentAccess] unlock completed", {
        userId: String(userId),
        resourceType,
        resourceId: String(resourceId),
        costCoins: normalizedCost,
        idempotencyKey: resolvedIdempotencyKey,
        alreadyUnlocked: false,
        spendFromBalance: walletResult.spendFromBalance,
        spendFromSpin: walletResult.spendFromSpin,
        balanceCoinsAfter: Number(walletResult.wallet?.balanceCoins || 0),
        spinCreditsAfter: Number((walletResult.wallet as any)?.spinCredits || 0),
      });

      return {
        alreadyUnlocked: false,
        access,
        wallet: walletResult.wallet,
        transaction: walletResult.transaction,
      };
    } catch (error: any) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }

      if (error?.code === 11000) {
        const access = await ContentAccess.findOne({
          user: userId,
          resourceType,
          resourceId,
        }).lean();
        if (access) {
          const wallet = await RewardService.getOrCreateWallet(userId);
          return {
            alreadyUnlocked: true,
            access,
            wallet,
            transaction: null,
          };
        }
      }

      console.error("[ContentAccess] unlock failed", {
        userId: String(userId),
        resourceType,
        resourceId: String(resourceId),
        costCoins: normalizedCost,
        idempotencyKey: resolvedIdempotencyKey,
        message: error?.message,
      });

      throw error instanceof ApiError
        ? error
        : new ApiError(500, "Unable to unlock resource");
    } finally {
      session.endSession();
    }
  }
}
