import { Request, Response } from "express";
import { WebReview } from "../../modals/webReview.model";
import { WebFaq } from "../../modals/webFaq.model";
import { WebBlog } from "../../modals/webBlog.model";
import { WebAboutus } from "../../modals/webAboutus.model";
import { WebFounder } from "../../modals/webFounder.model";
import { WebFeature } from "../../modals/webFeature.model";
import { WebHeroSection } from "../../modals/webHeroSection";

/**
 * GET all web CMS data (for homepage and public pages)
 */
export const getWebCMSData = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const [reviews, faqs, blogs, aboutUs, founder, features] =
      await Promise.all([
        WebReview.find({ isActive: true }).sort({ displayOrder: 1 }),
        WebFaq.find({ isActive: true }).sort({ displayOrder: 1 }),
        WebBlog.find({ isActive: true }).sort({ date: -1 }),
        WebAboutus.find({ isActive: true }),
        WebFounder.findOne({ isActive: true }),
        WebFeature.find({ isActive: true }).sort({ displayOrder: 1 }),
      ]);

    res.status(200).json({
      success: true,
      data: {
        reviews,
        faqs,
        blogs,
        aboutUs,
        founder,
        features,
      },
      message: "Web CMS data fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching web CMS data",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET reviews only
 */
export const getWebReviews = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const reviews = await WebReview.find({ isActive: true }).sort({
      createdAt: -1,
    });
    res.status(200).json({
      success: true,
      data: reviews,
      message: "Reviews fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching reviews",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * CREATE public review
 */
export const createWebReview = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { name, role, message, imageUrl, rating } = req.body;

    if (!name || !message) {
      res.status(400).json({
        success: false,
        message: "Name and message are required",
      });
      return;
    }

    const review = await WebReview.create({
      name: String(name).trim(),
      role: String(role || "User").trim(),
      message: String(message).trim(),
      imageUrl: String(imageUrl || "").trim(),
      rating: rating !== undefined && rating !== null ? Number(rating) : 5,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      data: review,
      message: "Review submitted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error submitting review",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET FAQs only
 */
export const getWebFaqs = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const faqs = await WebFaq.find({ isActive: true }).sort({
      displayOrder: 1,
    });
    res.status(200).json({
      success: true,
      data: faqs,
      message: "FAQs fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching FAQs",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET blogs only
 */
export const getWebBlogs = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { category } = req.query;
    const filter: any = { isActive: true };

    if (category) {
      filter.category = category;
    }

    const blogs = await WebBlog.find(filter).sort({ date: -1 });
    res.status(200).json({
      success: true,
      data: blogs,
      message: "Blogs fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching blogs",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET featured blog
 */
export const getFeaturedBlog = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const blog = await WebBlog.findOne({ isActive: true, isFeature: true });
    res.status(200).json({
      success: true,
      data: blog || null,
      message: "Featured blog fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching featured blog",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET blog by slug
 */
export const getBlogBySlug = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { slug } = req.params;
    const blog = await WebBlog.findOne({ slug, isActive: true });

    if (!blog) {
      res.status(404).json({
        success: false,
        message: "Blog not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: blog,
      message: "Blog fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching blog",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET about us content
 */
export const getWebAboutUs = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const aboutUs = await WebAboutus.find({ isActive: true });
    res.status(200).json({
      success: true,
      data: aboutUs,
      message: "About Us content fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching About Us content",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET founder information
 */
export const getWebFounder = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const founder = await WebFounder.findOne({ isActive: true });
    res.status(200).json({
      success: true,
      data: founder,
      message: "Founder information fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching founder information",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET features
 */
export const getWebFeatures = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const features = await WebFeature.find({ isActive: true }).sort({
      displayOrder: 1,
    });
    res.status(200).json({
      success: true,
      data: features,
      message: "Features fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching features",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET active hero section
 */
export const getWebHeroSection = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const heroSection = await WebHeroSection.findOne({ isActive: true });

    if (!heroSection) {
      res.status(404).json({
        success: false,
        data: null,
        message: "Active hero section not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: heroSection,
      message: "Hero section fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching hero section",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
