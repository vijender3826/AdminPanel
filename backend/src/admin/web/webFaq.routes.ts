import { Router } from "express";
import {
  getAllFaqs,
  getAllFaqsAdmin,
  getFaqById,
  createFaq,
  updateFaq,
  deleteFaq,
  toggleFaqStatus,
} from "./webFaq.controller";

const router = Router();

// Admin routes
router.get("/all", getAllFaqsAdmin);
router.post("/create", createFaq);
router.get("/:id", getFaqById);
router.put("/:id", updateFaq);
router.delete("/:id", deleteFaq);
router.patch("/:id/toggle-status", toggleFaqStatus);

export default router;
