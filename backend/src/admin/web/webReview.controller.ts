import { Request, Response } from "express";
import { WebReview } from "../../modals/webReview.model";
import ApiResponse from "../../utils/ApiResponse";

/**
 * GET all reviews
 */
export const getAllReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    const reviews = await WebReview.find({ isActive: true }).sort({ displayOrder: 1 });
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
 * GET all reviews (admin - including inactive)
 */
export const getAllReviewsAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const reviews = await WebReview.find()
      .sort({ displayOrder: 1 })
      .skip(skip)
      .limit(Number(limit));

    const totalItems = await WebReview.countDocuments();
    const totalPages = Math.ceil(totalItems / Number(limit));

    res.status(200).json(
      new ApiResponse(
        200,
        { result: reviews, pagination: { totalItems, totalPages, currentPage: Number(page), itemsPerPage: Number(limit) } },
        "Reviews fetched successfully"
      )
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching reviews",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET single review by ID
 */
export const getReviewById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const review = await WebReview.findById(id);

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: review,
      message: "Review fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching review",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * CREATE new review
 */
export const createReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, role, message, imageUrl, displayOrder, rating } = req.body;

    if (!name || !role || !message) {
      res.status(400).json({
        success: false,
        message: "Name, role, and message are required",
      });
      return;
    }

    const newReview = new WebReview({
      name,
      role,
      message,
      rating: rating !== undefined && rating !== null ? Number(rating) : 5,
      imageUrl,
      displayOrder: displayOrder || 0,
    });

    await newReview.save();

    res.status(201).json({
      success: true,
      data: newReview,
      message: "Review created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating review",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE review
 */
export const updateReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, role, message, imageUrl, isActive, displayOrder, rating } = req.body;

    const updatePayload: Record<string, unknown> = {
      name,
      role,
      message,
      imageUrl,
      isActive,
      displayOrder,
    };

    if (rating !== undefined && rating !== null && rating !== "") {
      updatePayload.rating = Number(rating);
    }

    const review = await WebReview.findByIdAndUpdate(
      id,
      updatePayload,
      { new: true, runValidators: true }
    );

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: review,
      message: "Review updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating review",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * DELETE review
 */
export const deleteReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const review = await WebReview.findByIdAndDelete(id);

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting review",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * TOGGLE review active status
 */
export const toggleReviewStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const review = await WebReview.findById(id);

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found",
      });
      return;
    }

    review.isActive = !review.isActive;
    await review.save();

    res.status(200).json({
      success: true,
      data: review,
      message: "Review status toggled successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error toggling review status",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
