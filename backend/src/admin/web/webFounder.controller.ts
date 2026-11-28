import { Request, Response } from "express";
import { WebFounder } from "../../modals/webFounder.model";
import ApiResponse from "../../utils/ApiResponse";

/**
 * GET founder information
 */
export const getFounder = async (req: Request, res: Response): Promise<void> => {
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
 * GET all founders (admin)
 */
export const getAllFoundersAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const founders = await WebFounder.find()
      .skip(skip)
      .limit(Number(limit));

    const totalItems = await WebFounder.countDocuments();
    const totalPages = Math.ceil(totalItems / Number(limit));

    res.status(200).json(
      new ApiResponse(
        200,
        { result: founders, pagination: { totalItems, totalPages, currentPage: Number(page), itemsPerPage: Number(limit) } },
        "Founders fetched successfully"
      )
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching founders",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET single founder by ID
 */
export const getFounderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const founder = await WebFounder.findById(id);

    if (!founder) {
      res.status(404).json({
        success: false,
        message: "Founder not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: founder,
      message: "Founder fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching founder",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * CREATE founder
 */
export const createFounder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, title, description, imageUrl, socialLinks } = req.body;

    if (!name || !title || !description) {
      res.status(400).json({
        success: false,
        message: "Name, title, and description are required",
      });
      return;
    }

    const newFounder = new WebFounder({
      name,
      title,
      description,
      imageUrl,
      socialLinks: socialLinks || {},
    });

    await newFounder.save();

    res.status(201).json({
      success: true,
      data: newFounder,
      message: "Founder created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating founder",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE founder
 */
export const updateFounder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, title, description, imageUrl, socialLinks, isActive } = req.body;

    const founder = await WebFounder.findByIdAndUpdate(
      id,
      {
        name,
        title,
        description,
        imageUrl,
        socialLinks,
        isActive,
      },
      { new: true, runValidators: true }
    );

    if (!founder) {
      res.status(404).json({
        success: false,
        message: "Founder not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: founder,
      message: "Founder updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating founder",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * DELETE founder
 */
export const deleteFounder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const founder = await WebFounder.findByIdAndDelete(id);

    if (!founder) {
      res.status(404).json({
        success: false,
        message: "Founder not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Founder deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting founder",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * TOGGLE founder active status
 */
export const toggleFounderStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const founder = await WebFounder.findById(id);

    if (!founder) {
      res.status(404).json({
        success: false,
        message: "Founder not found",
      });
      return;
    }

    founder.isActive = !founder.isActive;
    await founder.save();

    res.status(200).json({
      success: true,
      data: founder,
      message: "Founder status toggled successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error toggling founder status",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
