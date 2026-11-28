import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { NextFunction, Request, Response } from "express";
import { VideoCategoryService } from "../../services/videoCategory.service";

const formatSlug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const ensureSlug = (body: any) => {
  if (body.slug) body.slug = formatSlug(body.slug);
  else if (body.name) body.slug = formatSlug(body.name);
};

export class VideoCategoryController {
  static async createCategory(req: Request, res: Response, next: NextFunction) {
    try {
      ensureSlug(req.body);
      const result = await VideoCategoryService.create(req.body);
      if (!result) {
        return res
          .status(400)
          .json(new ApiError(400, "Failed to create video category"));
      }
      return res
        .status(201)
        .json(new ApiResponse(201, result, "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAllCategories(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await VideoCategoryService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getCategoryById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await VideoCategoryService.getById(req.params.id, false);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Video category not found"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateCategoryById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      ensureSlug(req.body);
      const result = await VideoCategoryService.updateById(
        req.params.id,
        req.body
      );
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to update video category"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteCategoryById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await VideoCategoryService.deleteById(req.params.id);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to delete video category"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
