import { NextFunction, Request, Response } from "express";
import { CommonService } from "../../services/common.services";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import { Blog } from "../../modals/blog.model";

const BlogService = new CommonService(Blog);

const formatSlug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const ensureBlogSlug = (body: any) => {
  if (body.slug) body.slug = formatSlug(body.slug);
  else if (body.title) body.slug = formatSlug(body.title);
};

export class BlogController {
  static async createBlog(req: Request, res: Response, next: NextFunction) {
    try {
      ensureBlogSlug(req.body);
      if (req.body.isPublished && !req.body.publishedAt) {
        req.body.publishedAt = new Date();
      }
      const result = await BlogService.create(req.body);
      if (!result) {
        return res.status(400).json(new ApiError(400, "Failed to create blog"));
      }
      return res
        .status(201)
        .json(new ApiResponse(201, result, "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAllBlogs(req: Request, res: Response, next: NextFunction) {
    try {
      const pipeline = [
        {
          $lookup: {
            from: "blogcategories",
            localField: "category",
            foreignField: "_id",
            as: "categoryData",
          },
        },
        {
          $unwind: { path: "$categoryData", preserveNullAndEmptyArrays: true },
        },
        {
          $project: {
            _id: 1,
            tags: 1,
            slug: 1,
            title: 1,
            summary: 1,
            content: 1,
            category: 1,
            createdAt: 1,
            updatedAt: 1,
            isPublished: 1,
            publishedAt: 1,
            featureImage: 1,
            categoryName: "$categoryData.name",
            categorySlug: "$categoryData.slug",
          },
        },
      ];
      const result = await BlogService.getAll(req.query, pipeline);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getBlogById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BlogService.getById(req.params.id, true);
      if (!result) {
        return res.status(404).json(new ApiError(404, "Blog not found"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateBlogById(req: Request, res: Response, next: NextFunction) {
    try {
      ensureBlogSlug(req.body);
      if (req.body.isPublished && !req.body.publishedAt) {
        req.body.publishedAt = new Date();
      }
      const result = await BlogService.updateById(req.params.id, req.body);
      if (!result) {
        return res.status(404).json(new ApiError(404, "Failed to update blog"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteBlogById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BlogService.deleteById(req.params.id);
      if (!result) {
        return res.status(404).json(new ApiError(404, "Failed to delete blog"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }
}
