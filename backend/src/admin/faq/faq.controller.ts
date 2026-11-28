import ApiError from "../../utils/ApiError";
import { Faq } from "../../modals/faq.model";
import ApiResponse from "../../utils/ApiResponse";
import { NextFunction, Request, Response } from "express";
import { CommonService } from "../../services/common.services";

const FaqService = new CommonService(Faq);

export class FaqController {
  static async createFaq(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await FaqService.create(req.body);
      if (!result)
        return res.status(400).json(new ApiError(400, "Failed to create Faq"));
      return res
        .status(201)
        .json(new ApiResponse(201, result, "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAllFaqs(req: Request, res: Response, next: NextFunction) {
    try {
      // Get user role from query parameter (accept both usertype and userType) OR auth token
      // For public API: query parameter takes precedence, defaults to "all"
      // For admin API: uses auth token role
      let userRole = (req.query.usertype as string) || (req.query.userType as string) || (req as any).user?.role || "all";
      
      // Validate userRole is a valid role
      const validRoles = ["all", "brand", "influencer", "videographer", "user"];
      if (!validRoles.includes(userRole)) {
        userRole = "all";
      }

      // Parse pagination parameters
      const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
      const limit = Math.max(parseInt(req.query.limit as string, 10) || 10, 1);
      const skipCount = (page - 1) * limit;

      // Parse sort parameters
      const sortKey = (req.query.sortKey as string) || "createdAt";
      const sortDir: any = (req.query.sortDir as string) || "desc";
      const sortObj: any = {};
      sortObj[sortKey] = sortDir === "asc" ? 1 : -1;

      // Build filter query - get all active FAQs first
      let filter: any = { isActive: true };

      // Apply visibility filter based on userRole
      if (userRole !== "all") {
        // Show FAQs that are visible to "all" OR to the specific user type
        filter.$or = [
          { visibilityFor: "all" },
          { visibilityFor: userRole },
        ];
      } else {
        // If userRole is "all", show only "all" visibility FAQs
        filter.visibilityFor = "all";
      }

      // Get total count for pagination
      const totalItems = await Faq.countDocuments(filter);
      const totalPages = Math.ceil(totalItems / limit);

      // Fetch FAQs with populate and pagination
      const result = await Faq.find(filter)
        .populate("category", "name description")
        .sort(sortObj)
        .skip(skipCount)
        .limit(limit)
        .lean();

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { result, pagination: { totalItems, totalPages, currentPage: page, itemsPerPage: limit } },
            "Data fetched successfully"
          )
        );
    } catch (err) {
      next(err);
    }
  }

  static async getFaqById(req: Request, res: Response, next: NextFunction) {
    try {
      const { role } = (req as any).user;
      const result = await FaqService.getById(req.params.id, role !== "admin");
      if (!result)
        return res.status(404).json(new ApiError(404, "Faq not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateFaqById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await FaqService.updateById(req.params.id, req.body);
      if (!result)
        return res.status(404).json(new ApiError(404, "Failed to update Faq"));
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteFaqById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await FaqService.deleteById(req.params.id);
      if (!result)
        return res.status(404).json(new ApiError(404, "Failed to delete Faq"));
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
