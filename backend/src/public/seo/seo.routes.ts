import express from "express";
import { SeoController } from "../../admin/seo/seo.controller";
import { asyncHandler } from "../../utils/asyncHandler";

const router = express.Router();

router.get("/robots.txt", asyncHandler(SeoController.getRobotsTxt));
router.get("/sitemap.xml", asyncHandler(SeoController.getSitemapXml));
router.get("/:pageSlug", asyncHandler(SeoController.getSeoBySlug));
router.get("/", asyncHandler(SeoController.getSeoBySlug));

export default router;
