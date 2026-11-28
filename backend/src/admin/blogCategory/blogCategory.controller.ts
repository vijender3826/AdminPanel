import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { NextFunction, Request, Response } from "express";
import { CommonService } from "../../services/common.services";
import { BlogCategory } from "../../modals/blogCategory.model";

const BlogCategoryService = new CommonService(BlogCategory);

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

export class BlogCategoryController {
  static async createCategory(req: Request, res: Response, next: NextFunction) {
    try {
      ensureSlug(req.body);
      const result = await BlogCategoryService.create(req.body);
      if (!result) {
        return res
          .status(400)
          .json(new ApiError(400, "Failed to create blog category"));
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
      const result = await BlogCategoryService.getAll(req.query);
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
      const result = await BlogCategoryService.getById(req.params.id, false);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Blog category not found"));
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
      const result = await BlogCategoryService.updateById(
        req.params.id,
        req.body
      );
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to update blog category"));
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
      const result = await BlogCategoryService.deleteById(req.params.id);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to delete blog category"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
