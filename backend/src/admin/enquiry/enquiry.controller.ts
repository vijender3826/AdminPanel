import { Request, Response } from "express";
import { WebEnquiry } from "../../modals/enquiry.model";
import ApiResponse from "../../utils/ApiResponse";

/**
 * CREATE enquiry
 */
export const createEnquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userType,
      name,
      email,
      phone,
      userDetails,
      brandDetails,
      influenceDetails,
      videographerDetails,
    } = req.body;

    // Validation
    if (!userType || !name || !email || !phone) {
      res.status(400).json({
        success: false,
        message: "Missing required fields: userType, name, email, phone",
      });
      return;
    }

    const enquiry = await WebEnquiry.create({
      userType,
      name,
      email,
      phone,
      status: "pending",
      userDetails,
      brandDetails,
      influenceDetails,
      videographerDetails,
    });

    res.status(201).json({
      success: true,
      data: enquiry,
      message: "Enquiry created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating enquiry",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET all enquiries with filters by userType and status
 * Query params: ?userType=brands&status=pending&page=1&limit=10
 */
export const getAllEnquiries = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userType, status, page = 1, limit = 10 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    // Build filter object
    const filter: any = {};

    if (userType) {
      filter.userType = userType;
    }

    if (status) {
      filter.status = status;
    }

    const enquiries = await WebEnquiry.find(filter)
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const totalItems = await WebEnquiry.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / Number(limit));

    res.status(200).json(
      new ApiResponse(
        200,
        {
          result: enquiries,
          pagination: {
            totalItems,
            totalPages,
            currentPage: Number(page),
            itemsPerPage: Number(limit),
          },
          filters: { userType: userType || "all", status: status || "all" },
        },
        "Enquiries fetched successfully"
      )
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching enquiries",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET single enquiry by ID
 */
export const getEnquiryById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const enquiry = await WebEnquiry.findById(id);

    if (!enquiry) {
      res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: enquiry,
      message: "Enquiry fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching enquiry",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE enquiry status
 */
export const updateEnquiryStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !["pending", "contacted", "completed"].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Valid status required: pending, contacted, or completed",
      });
      return;
    }

    const enquiry = await WebEnquiry.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!enquiry) {
      res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: enquiry,
      message: "Enquiry status updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating enquiry",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE full enquiry
 */
export const updateEnquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const enquiry = await WebEnquiry.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!enquiry) {
      res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: enquiry,
      message: "Enquiry updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating enquiry",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * DELETE enquiry
 */
export const deleteEnquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const enquiry = await WebEnquiry.findByIdAndDelete(id);

    if (!enquiry) {
      res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: enquiry,
      message: "Enquiry deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting enquiry",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET enquiry statistics
 */
export const getEnquiryStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await WebEnquiry.aggregate([
      {
        $group: {
          _id: "$userType",
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          contacted: {
            $sum: { $cond: [{ $eq: ["$status", "contacted"] }, 1, 0] },
          },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: stats,
      message: "Enquiry statistics fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching statistics",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
