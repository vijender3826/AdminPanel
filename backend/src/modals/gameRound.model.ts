import mongoose, { Schema, Document, model } from "mongoose";

export enum GameType {
  SPIN = "spin",
  TRIVIA = "trivia",
  MINI_GAME = "mini_game",
}

export enum GameOutcome {
  WIN = "win",
  LOSE = "lose",
  TIMEOUT = "timeout",
  FORFEIT = "forfeit",
}

export interface IGameRound extends Document {
  user: mongoose.Types.ObjectId;
  gameType: GameType;
  outcome: GameOutcome;
  prizeCoins: number;
  state: "started" | "completed";
  payload?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const GameRoundSchema = new Schema<IGameRound>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    gameType: { type: String, enum: Object.values(GameType), required: true },
    outcome: { type: String, enum: Object.values(GameOutcome), required: true },
    prizeCoins: { type: Number, default: 0 },
    state: { type: String, enum: ["started", "completed"], default: "completed" },
    payload: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const GameRound =
  mongoose.models.GameRound || model<IGameRound>("GameRound", GameRoundSchema);
