import mongoose, { Document, Schema } from "mongoose";

export interface IWalletTransaction {
  _id?: Schema.Types.ObjectId;
  type: "credit" | "debit";
  source?: string;
  amount: number;
  currency?: string;
  meta?: Record<string, any>;
  createdAt?: Date;
}

export interface IWallet extends Document {
  userId: Schema.Types.ObjectId;
  balance: number;
  coins: number;
  transactions: IWalletTransaction[];
}

const WalletSchema = new Schema<IWallet>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    balance: { type: Number, default: 0 },
    coins: { type: Number, default: 0 },
    transactions: [
      {
        type: {
          type: String,
          enum: ["credit", "debit"],
          required: true,
        },
        source: { type: String, default: "system" },
        amount: { type: Number, required: true },
        currency: { type: String, default: "INR" },
        meta: { type: Schema.Types.Mixed },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Wallet = mongoose.model<IWallet>("Wallet", WalletSchema);
export default Wallet;
