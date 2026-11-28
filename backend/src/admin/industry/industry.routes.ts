import express from "express";
import { AdminRole } from "../../modals/admin.model";
import { IndustryController } from "./industry.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import {
  dynamicUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import Industry from "../../modals/industry.model";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";

const router = express.Router();

router
  .get("/", asyncHandler(IndustryController.getAllIndustries))
  .get("/:id", asyncHandler(IndustryController.getIndustryById));

router.use(authenticateToken, authorize(AdminRole.ADMIN));

router
  .post(
    "/",
    dynamicUpload([{ name: "img", maxCount: 1 }]),
    s3UploaderMiddleware("industries"),
    asyncHandler(
      mediaUrlMiddleware(Industry, [{ key: "img", type: "single" }]),
    ),
    asyncHandler(IndustryController.createIndustry),
  )
  .put(
    "/:id",
    dynamicUpload([{ name: "img", maxCount: 1 }]),
    s3UploaderMiddleware("industries"),
    asyncHandler(
      mediaUrlMiddleware(Industry, [
        { key: "img", type: "single", useExtractOnUpdate: true },
      ]),
    ),
    asyncHandler(IndustryController.updateIndustryById),
  )
  .delete("/:id", asyncHandler(IndustryController.deleteIndustryById));

export default router;
