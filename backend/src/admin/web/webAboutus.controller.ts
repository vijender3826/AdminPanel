import { Request, Response } from "express";
import { WebAboutus } from "../../modals/webAboutus.model";
import ApiResponse from "../../utils/ApiResponse";

/**
 * GET about us content
 */
export const getAboutUsContent = async (req: Request, res: Response): Promise<void> => {
  try {
    const content = await WebAboutus.findOne({ sectionType: "main", isActive: true });
    res.status(200).json({
      success: true,
      data: content,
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
 * GET all about us sections (admin)
 */
export const getAllAboutUsAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const content = await WebAboutus.find()
      .skip(skip)
      .limit(Number(limit));

    const totalItems = await WebAboutus.countDocuments();
    const totalPages = Math.ceil(totalItems / Number(limit));

    res.status(200).json(
      new ApiResponse(
        200,
        { result: content, pagination: { totalItems, totalPages, currentPage: Number(page), itemsPerPage: Number(limit) } },
        "About Us content fetched successfully"
      )
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching About Us content",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET single about us by ID
 */
export const getAboutUsById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const content = await WebAboutus.findById(id);

    if (!content) {
      res.status(404).json({
        success: false,
        message: "About Us content not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: content,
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
 * CREATE about us content
 */
export const createAboutUs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, description, mainImageUrl, sectionType } = req.body;

    if (!title || !description) {
      res.status(400).json({
        success: false,
        message: "Title and description are required",
      });
      return;
    }

    const newContent = new WebAboutus({
      title,
      description,
      mainImageUrl,
      sectionType: sectionType || "main",
    });

    await newContent.save();

    res.status(201).json({
      success: true,
      data: newContent,
      message: "About Us content created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating About Us content",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE about us content
 */
export const updateAboutUs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { 
      title, 
      description, 
      mainImageUrl, 
      sectionType, 
      isActive,
      journeyLabel,
      journeyMainTitle,
      journeyTimeline
    } = req.body;

    const content = await WebAboutus.findByIdAndUpdate(
      id,
      {
        title,
        description,
        mainImageUrl,
        sectionType,
        isActive,
        journeyLabel,
        journeyMainTitle,
        journeyTimeline,
      },
      { new: true, runValidators: true }
    );

    if (!content) {
      res.status(404).json({
        success: false,
        message: "About Us content not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: content,
      message: "About Us content updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating About Us content",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * DELETE about us content
 */
export const deleteAboutUs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const content = await WebAboutus.findByIdAndDelete(id);

    if (!content) {
      res.status(404).json({
        success: false,
        message: "About Us content not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "About Us content deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting About Us content",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * TOGGLE about us active status
 */
export const toggleAboutUsStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const content = await WebAboutus.findById(id);

    if (!content) {
      res.status(404).json({
        success: false,
        message: "About Us content not found",
      });
      return;
    }

    content.isActive = !content.isActive;
    await content.save();

    res.status(200).json({
      success: true,
      data: content,
      message: "About Us status toggled successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error toggling About Us status",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
