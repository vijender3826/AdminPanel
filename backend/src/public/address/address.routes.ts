import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { AddressController } from "./address.controller";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";

const router = express.Router();

router
  .post(
    "/",
   
    asyncHandler(AddressController.createAddress)
  )
  .get(
    "/",
    authenticateToken,
    // authorize("user"),
    asyncHandler(AddressController.getAllAddresses)
  )
  .get(
    "/:id",
    authenticateToken,
    authorize("user"),
    asyncHandler(AddressController.getAddressById)
  )
  .put(
    "/:id",
    authenticateToken,
    authorize("user"),
    asyncHandler(AddressController.updateAddressById)
  )
  .delete(
    "/:id",
    authenticateToken,
    authorize("user"),
    asyncHandler(AddressController.deleteAddressById)
  );

export default router;
