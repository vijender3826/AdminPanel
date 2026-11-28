import { Router } from "express";
import {
  getWebCMSData,
  getWebReviews,
  createWebReview,
  getWebFaqs,
  getWebBlogs,
  getFeaturedBlog,
  getBlogBySlug,
  getWebAboutUs,
  getWebFounder,
  getWebFeatures,
  getWebHeroSection,
} from "./web.controller";

const router = Router();

// Public routes - fetch all web CMS data
router.get("/all", getWebCMSData);

// Specific data endpoints
router.get("/reviews", getWebReviews);
router.post("/reviews", createWebReview);
router.get("/faqs", getWebFaqs);
router.get("/blogs", getWebBlogs);
router.get("/blogs/featured", getFeaturedBlog);
router.get("/blogs/slug/:slug", getBlogBySlug);
router.get("/about-us", getWebAboutUs);
router.get("/founder", getWebFounder);
router.get("/features", getWebFeatures);
router.get("/hero", getWebHeroSection);

export default router;
