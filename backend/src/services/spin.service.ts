import mongoose from "mongoose";
import ApiError from "../utils/ApiError";
import { GameOutcome, GameRound, GameType } from "../modals/gameRound.model";
import { RewardSpinState } from "../modals/rewardSpinState.model";
import { RewardService } from "./reward.service";
import {
  TransactionSource,
  TransactionType,
} from "../modals/rewardTransaction.model";
import {
  PlatformPricingSettingsService,
  SpinSettingsSnapshot,
} from "./platformPricingSettings.service";
import { config } from "../config/config";

type SpinStatusSnapshot = {
  settings: SpinSettingsSnapshot;
  currentDateKey: string;
  lastSpinDateKey: string;
  spinsUsedToday: number;
  totalSpinsUsed: number;
  totalCoinsWon: number;
  remainingSpins: number;
  canSpin: boolean;
};

const getDateKey = (timeZone = config.cron.timezone || "Asia/Kolkata") =>
  new Date().toLocaleDateString("en-CA", { timeZone });

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const normalizeStateForDate = (state: any, dateKey: string) => {
  if (!state.lastSpinDateKey || state.lastSpinDateKey !== dateKey) {
    state.lastSpinDateKey = dateKey;
    state.spinsUsedToday = 0;
  }
  return state;
};

export class SpinService {
  static async getSpinStatus(userId: mongoose.Types.ObjectId) {
    const snapshot = PlatformPricingSettingsService.getSnapshot();
    const todayKey = getDateKey();
    const state = await RewardSpinState.findOne({ user: userId }).lean();
    const normalized = state
      ? normalizeStateForDate({ ...state }, todayKey)
      : {
          lastSpinDateKey: todayKey,
          spinsUsedToday: 0,
          totalSpinsUsed: 0,
          totalCoinsWon: 0,
        };

    const remainingSpins = Math.max(
      0,
      snapshot.spin.dailySpinLimit - (normalized.spinsUsedToday || 0),
    );

    const wallet = await RewardService.getOrCreateWallet(userId);

    const payload: SpinStatusSnapshot & {
      walletBalance: number;
      walletSpinCredits: number;
      walletStatus: string;
      recentOutcome?: string;
      recentPrizeCoins?: number;
      recentSegmentIndex?: number;
      wheelSegments: SpinSettingsSnapshot["wheelSegments"];
    } = {
      settings: snapshot.spin,
      currentDateKey: todayKey,
      lastSpinDateKey: normalized.lastSpinDateKey || todayKey,
      spinsUsedToday: normalized.spinsUsedToday || 0,
      totalSpinsUsed: normalized.totalSpinsUsed || 0,
      totalCoinsWon: normalized.totalCoinsWon || 0,
      remainingSpins,
      canSpin: remainingSpins > 0,
      walletBalance: wallet.balanceCoins,
      walletSpinCredits: Number((wallet as any).spinCredits || 0),
      walletStatus: wallet.status,
      recentOutcome: normalized.lastOutcome,
      recentPrizeCoins: normalized.lastPrizeCoins,
      recentSegmentIndex: normalized.lastSegmentIndex,
      wheelSegments: snapshot.spin.wheelSegments,
    };

    return payload;
  }

  static async spin(userId: mongoose.Types.ObjectId) {
    const snapshot = PlatformPricingSettingsService.getSnapshot();
    const segments = snapshot.spin.wheelSegments;

    if (!Array.isArray(segments) || segments.length === 0) {
      throw new ApiError(400, "Spin wheel is not configured");
    }

    const session = await mongoose.startSession();
    try {
      session.startTransaction();

      const todayKey = getDateKey();
      let state = await RewardSpinState.findOne({ user: userId }).session(
        session,
      );

      if (!state) {
        state = await RewardSpinState.create(
          [
            {
              user: userId,
              lastSpinDateKey: todayKey,
              spinsUsedToday: 0,
              totalSpinsUsed: 0,
              totalCoinsWon: 0,
            },
          ],
          { session },
        ).then((result) => result[0]);
      }

      normalizeStateForDate(state, todayKey);

      if (state.spinsUsedToday >= snapshot.spin.dailySpinLimit) {
        throw new ApiError(403, "Daily spin limit reached");
      }

      const segmentIndex = randomInt(0, segments.length - 1);
      const chosenSegment = segments[segmentIndex];
      const prizeCoins = Math.max(0, Math.round(chosenSegment.coins || 0));
      const outcome = prizeCoins > 0 ? GameOutcome.WIN : GameOutcome.LOSE;

      const round = await GameRound.create(
        [
          {
            user: userId,
            gameType: GameType.SPIN,
            outcome,
            prizeCoins,
            state: "completed",
            payload: {
              segmentIndex,
              segment: chosenSegment,
              dateKey: todayKey,
              dailySpinLimit: snapshot.spin.dailySpinLimit,
            },
          },
        ],
        { session },
      ).then((result) => result[0]);

      const { wallet, transaction } = await RewardService.adjustBalance(
        {
          userId,
          coins: prizeCoins,
          type: TransactionType.EARN,
          source: TransactionSource.SPIN,
          bucket: "spin",
          referenceId: round._id.toString(),
          metadata: {
            segmentIndex,
            segment: chosenSegment,
            dateKey: todayKey,
            dailySpinLimit: snapshot.spin.dailySpinLimit,
          },
          idempotencyKey: `spin:${userId.toString()}:${todayKey}:${state.spinsUsedToday + 1}`,
        },
        session,
      );

      state.spinsUsedToday += 1;
      state.totalSpinsUsed += 1;
      state.totalCoinsWon += prizeCoins;
      state.lastSpinAt = new Date();
      state.lastPrizeCoins = prizeCoins;
      state.lastSegmentIndex = segmentIndex;
      state.lastOutcome = outcome === GameOutcome.WIN ? "win" : "lose";
      state.lastSpinDateKey = todayKey;
      await state.save({ session });

      await session.commitTransaction();

      const remainingSpins = Math.max(
        0,
        snapshot.spin.dailySpinLimit - state.spinsUsedToday,
      );

      return {
        prizeCoins,
        outcome,
        segmentIndex,
        segment: chosenSegment,
        roundId: round._id,
        transactionId: transaction._id,
        walletBalance: wallet.balanceCoins,
        walletSpinCredits: Number((wallet as any).spinCredits || 0),
        totalCoinsWon: state.totalCoinsWon,
        spinsUsedToday: state.spinsUsedToday,
        remainingSpins,
        dailySpinLimit: snapshot.spin.dailySpinLimit,
        dateKey: todayKey,
        wheelSegments: snapshot.spin.wheelSegments,
        conversionRate: snapshot.spin.coinToMoneyRate,
        minimumCoinsToConvert: snapshot.spin.minimumCoinsToConvert,
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}
