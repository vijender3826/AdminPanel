import { Request, Response } from "express";
import { WebFaq } from "../../modals/webFaq.model";
import ApiResponse from "../../utils/ApiResponse";

/**
 * GET all FAQs (excluding inactive)
 */
export const getAllFaqs = async (req: Request, res: Response): Promise<void> => {
  try {
    const faqs = await WebFaq.find({ isActive: true }).sort({ displayOrder: 1 });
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
 * GET all FAQs (admin - including inactive)
 */
export const getAllFaqsAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10, category } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const filter: any = {};
    if (category) filter.category = category;

    const faqs = await WebFaq.find(filter)
      .sort({ displayOrder: 1 })
      .skip(skip)
      .limit(Number(limit));

    const totalItems = await WebFaq.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / Number(limit));

    res.status(200).json(
      new ApiResponse(
        200,
        { result: faqs, pagination: { totalItems, totalPages, currentPage: Number(page), itemsPerPage: Number(limit) } },
        "FAQs fetched successfully"
      )
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching FAQs",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET single FAQ by ID
 */
export const getFaqById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const faq = await WebFaq.findById(id);

    if (!faq) {
      res.status(404).json({
        success: false,
        message: "FAQ not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: faq,
      message: "FAQ fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching FAQ",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * CREATE new FAQ
 */
export const createFaq = async (req: Request, res: Response): Promise<void> => {
  try {
    const { question, answer, category, displayOrder } = req.body;

    if (!question || !answer) {
      res.status(400).json({
        success: false,
        message: "Question and answer are required",
      });
      return;
    }

    const newFaq = new WebFaq({
      question,
      answer,
      category: category || "General",
      displayOrder: displayOrder || 0,
    });

    await newFaq.save();

    res.status(201).json({
      success: true,
      data: newFaq,
      message: "FAQ created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating FAQ",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE FAQ
 */
export const updateFaq = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { question, answer, category, isActive, displayOrder } = req.body;

    const faq = await WebFaq.findByIdAndUpdate(
      id,
      {
        question,
        answer,
        category,
        isActive,
        displayOrder,
      },
      { new: true, runValidators: true }
    );

    if (!faq) {
      res.status(404).json({
        success: false,
        message: "FAQ not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: faq,
      message: "FAQ updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating FAQ",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * DELETE FAQ
 */
export const deleteFaq = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const faq = await WebFaq.findByIdAndDelete(id);

    if (!faq) {
      res.status(404).json({
        success: false,
        message: "FAQ not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "FAQ deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting FAQ",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * TOGGLE FAQ active status
 */
export const toggleFaqStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const faq = await WebFaq.findById(id);

    if (!faq) {
      res.status(404).json({
        success: false,
        message: "FAQ not found",
      });
      return;
    }

    faq.isActive = !faq.isActive;
    await faq.save();

    res.status(200).json({
      success: true,
      data: faq,
      message: "FAQ status toggled successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error toggling FAQ status",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
