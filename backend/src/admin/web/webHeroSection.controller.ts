import { Request, Response } from "express";
import { WebHeroSection } from "../../modals/webHeroSection";
import ApiResponse from "../../utils/ApiResponse";

export const createHeroSection = async (req: Request, res: Response) => {
  try {
    const { subtitleText, mainTitle, leftPhoneImage, centerPhoneImage, rightPhoneImage, buttonText, buttonLink, isActive } = req.body;

    // Check if hero section already exists - only one should exist
    const existing = await WebHeroSection.findOne();
    if (existing) {
      return res.status(400).json(
        new ApiResponse(400, null, "Hero section already exists. Please update the existing one.")
      );
    }

    const heroSection = new WebHeroSection({
      subtitleText,
      mainTitle,
      leftPhoneImage,
      centerPhoneImage,
      rightPhoneImage,
      buttonText,
      buttonLink,
      isActive,
    });

    await heroSection.save();
    res.status(201).json(
      new ApiResponse(201, heroSection, "Hero section created successfully")
    );
  } catch (error: any) {
    res.status(500).json(
      new ApiResponse(500, null, error.message || "Error creating hero section")
    );
  }
};

export const getHeroSections = async (req: Request, res: Response) => {
  try {
    // Get pagination params with defaults
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get total count
    const totalItems = await WebHeroSection.countDocuments();

    // Fetch paginated data
    const heroSections = await WebHeroSection.find()
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const totalPages = Math.ceil(totalItems / limit) || 0;

    res.status(200).json(
      new ApiResponse(
        200,
        { 
          result: heroSections,
          pagination: { 
            totalItems, 
            totalPages, 
            currentPage: page, 
            itemsPerPage: limit 
          } 
        },
        "Hero sections fetched successfully"
      )
    );
  } catch (error: any) {
    res.status(500).json(
      new ApiResponse(500, null, error.message || "Error fetching hero sections")
    );
  }
};

export const getHeroSectionById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const heroSection = await WebHeroSection.findById(id);

    if (!heroSection) {
      return res.status(404).json(
        new ApiResponse(404, null, "Hero section not found")
      );
    }

    res.status(200).json(
      new ApiResponse(200, heroSection, "Hero section fetched successfully")
    );
  } catch (error: any) {
    res.status(500).json(
      new ApiResponse(500, null, error.message || "Error fetching hero section")
    );
  }
};

export const getActiveHeroSection = async (req: Request, res: Response) => {
  try {
    const heroSection = await WebHeroSection.findOne({ isActive: true });

    if (!heroSection) {
      return res.status(404).json(
        new ApiResponse(404, null, "Active hero section not found")
      );
    }

    res.status(200).json(
      new ApiResponse(200, heroSection, "Active hero section fetched successfully")
    );
  } catch (error: any) {
    res.status(500).json(
      new ApiResponse(500, null, error.message || "Error fetching active hero section")
    );
  }
};

export const updateHeroSection = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { subtitleText, mainTitle, leftPhoneImage, centerPhoneImage, rightPhoneImage, buttonText, buttonLink, isActive } = req.body;

    const heroSection = await WebHeroSection.findByIdAndUpdate(
      id,
      {
        subtitleText,
        mainTitle,
        leftPhoneImage,
        centerPhoneImage,
        rightPhoneImage,
        buttonText,
        buttonLink,
        isActive,
      },
      { new: true, runValidators: true }
    );

    if (!heroSection) {
      return res.status(404).json(
        new ApiResponse(404, null, "Hero section not found")
      );
    }

    res.status(200).json(
      new ApiResponse(200, heroSection, "Hero section updated successfully")
    );
  } catch (error: any) {
    res.status(500).json(
      new ApiResponse(500, null, error.message || "Error updating hero section")
    );
  }
};

export const deleteHeroSection = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const heroSection = await WebHeroSection.findByIdAndDelete(id);

    if (!heroSection) {
      return res.status(404).json(
        new ApiResponse(404, null, "Hero section not found")
      );
    }

    res.status(200).json(
      new ApiResponse(200, heroSection, "Hero section deleted successfully")
    );
  } catch (error: any) {
    res.status(500).json(
      new ApiResponse(500, null, error.message || "Error deleting hero section")
    );
  }
};
