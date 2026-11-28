import { Router } from "express";
import webReviewRoutes from "./webReview.routes";
import webFaqRoutes from "./webFaq.routes";
import webBlogRoutes from "./webBlog.routes";
import webAboutusRoutes from "./webAboutus.routes";
import webFounderRoutes from "./webFounder.routes";
import webFeatureRoutes from "./webFeature.routes";
import webHeroSectionRoutes from "./webHeroSection.routes"; // Importing hero section routes
const router = Router();

// Web CMS Admin Routes
router.use("/web/reviews", webReviewRoutes);
router.use("/web/faqs", webFaqRoutes);
router.use("/web/blogs", webBlogRoutes);
router.use("/web/about-us", webAboutusRoutes);
router.use("/web/founders", webFounderRoutes);
router.use("/web/features", webFeatureRoutes);
router.use("/web/hero", webHeroSectionRoutes); // Importing hero section routes

export default router;
