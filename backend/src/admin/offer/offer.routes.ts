import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { OfferController } from "./offer.controller";

const router = express.Router();

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post("/", asyncHandler(OfferController.createOffer))
  .get("/", asyncHandler(OfferController.getAllOffers))
  .get("/:id", asyncHandler(OfferController.getOfferById))
  .put("/:id", asyncHandler(OfferController.updateOfferById))
  .delete("/:id", asyncHandler(OfferController.deleteOfferById));

export default router;
