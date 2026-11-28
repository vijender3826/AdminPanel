import { Request, Response } from "express";
import { WebFeature } from "../../modals/webFeature.model";
import ApiResponse from "../../utils/ApiResponse";

/**
 * GET all features
 */
export const getAllFeatures = async (req: Request, res: Response): Promise<void> => {
  try {
    const features = await WebFeature.find({ isActive: true }).sort({ displayOrder: 1 });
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
 * GET all features (admin - including inactive)
 */
export const getAllFeaturesAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const features = await WebFeature.find()
      .sort({ displayOrder: 1 })
      .skip(skip)
      .limit(Number(limit));

    const totalItems = await WebFeature.countDocuments();
    const totalPages = Math.ceil(totalItems / Number(limit));

    res.status(200).json(
      new ApiResponse(
        200,
        { result: features, pagination: { totalItems, totalPages, currentPage: Number(page), itemsPerPage: Number(limit) } },
        "Features fetched successfully"
      )
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching features",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET single feature by ID
 */
export const getFeatureById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const feature = await WebFeature.findById(id);

    if (!feature) {
      res.status(404).json({
        success: false,
        message: "Feature not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: feature,
      message: "Feature fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching feature",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * CREATE new feature
 */
export const createFeature = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, description, phoneImageUrl, displayOrder } = req.body;

    if (!title || !description) {
      res.status(400).json({
        success: false,
        message: "Title and description are required",
      });
      return;
    }

    const newFeature = new WebFeature({
      title,
      description,
      phoneImageUrl,
      displayOrder: displayOrder || 0,
    });

    await newFeature.save();

    res.status(201).json({
      success: true,
      data: newFeature,
      message: "Feature created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating feature",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE feature
 */
export const updateFeature = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, phoneImageUrl, isActive, displayOrder } = req.body;

    const feature = await WebFeature.findByIdAndUpdate(
      id,
      {
        title,
        description,
        phoneImageUrl,
        isActive,
        displayOrder,
      },
      { new: true, runValidators: true }
    );

    if (!feature) {
      res.status(404).json({
        success: false,
        message: "Feature not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: feature,
      message: "Feature updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating feature",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * DELETE feature
 */
export const deleteFeature = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const feature = await WebFeature.findByIdAndDelete(id);

    if (!feature) {
      res.status(404).json({
        success: false,
        message: "Feature not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Feature deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting feature",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * TOGGLE feature active status
 */
export const toggleFeatureStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const feature = await WebFeature.findById(id);

    if (!feature) {
      res.status(404).json({
        success: false,
        message: "Feature not found",
      });
      return;
    }

    feature.isActive = !feature.isActive;
    await feature.save();

    res.status(200).json({
      success: true,
      data: feature,
      message: "Feature status toggled successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error toggling feature status",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
