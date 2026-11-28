import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { MessageController } from "./message.controller";

const router = express.Router();

router
  .post("/", asyncHandler(MessageController.createMessage))
  .get("/", asyncHandler(MessageController.getAllMessages))
  .get("/:id", asyncHandler(MessageController.getMessageById))
  .put("/:id", asyncHandler(MessageController.updateMessageById))
  .delete("/:id", asyncHandler(MessageController.deleteMessageById));

export default router;
