import express from "express";
import { BankController } from "../../admin/bank/bank.controller";
import { asyncHandler } from "../../utils/asyncHandler";

const router = express.Router();

router.get("/", asyncHandler(BankController.getPublicBanks));

export default router;
