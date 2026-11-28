import { Router } from "express";
import {
  createHeroSection,
  getHeroSections,
  getHeroSectionById,
  getActiveHeroSection,
  updateHeroSection,
  deleteHeroSection,
} from "./webHeroSection.controller";
import { dynamicUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";
import { mediaUrlMiddleware } from "../../middlewares/mediaUrlMiddleware";
import { WebHeroSection } from "../../modals/webHeroSection";

const router = Router();

// Admin routes
router.get("/", getHeroSections);
router.post(
  "/create",
  dynamicUpload([
    { name: "leftPhoneImage", maxCount: 1 },
    { name: "centerPhoneImage", maxCount: 1 },
    { name: "rightPhoneImage", maxCount: 1 },
  ]),
  s3UploaderMiddleware("web-cms/hero"),
  mediaUrlMiddleware(WebHeroSection, [
    { key: "leftPhoneImage", type: "single" },
    { key: "centerPhoneImage", type: "single" },
    { key: "rightPhoneImage", type: "single" },
  ]),
  createHeroSection
);
router.get("/:id", getHeroSectionById);
router.put(
  "/:id",
  dynamicUpload([
    { name: "leftPhoneImage", maxCount: 1 },
    { name: "centerPhoneImage", maxCount: 1 },
    { name: "rightPhoneImage", maxCount: 1 },
  ]),
  s3UploaderMiddleware("web-cms/hero"),
  mediaUrlMiddleware(WebHeroSection, [
    { key: "leftPhoneImage", type: "single", useExtractOnUpdate: true },
    { key: "centerPhoneImage", type: "single", useExtractOnUpdate: true },
    { key: "rightPhoneImage", type: "single", useExtractOnUpdate: true },
  ]),
  updateHeroSection
);
router.delete("/:id", deleteHeroSection);

export default router;
