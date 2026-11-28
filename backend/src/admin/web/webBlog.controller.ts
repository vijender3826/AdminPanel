import { Request, Response } from "express";
import { WebBlog } from "../../modals/webBlog.model";
import ApiResponse from "../../utils/ApiResponse";

/**
 * GET all blogs
 */
export const getAllBlogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const blogs = await WebBlog.find({ isActive: true }).sort({ date: -1 });
    res.status(200).json({
      success: true,
      data: blogs,
      message: "Blogs fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching blogs",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET featured blog
 */
export const getFeaturedBlog = async (req: Request, res: Response): Promise<void> => {
  try {
    const blog = await WebBlog.findOne({ isActive: true, isFeature: true });
    res.status(200).json({
      success: true,
      data: blog || null,
      message: "Featured blog fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching featured blog",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET all blogs (admin - including inactive)
 */
export const getAllBlogsAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10, category } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const filter: any = {};
    if (category) filter.category = category;

    const blogs = await WebBlog.find(filter)
      .sort({ date: -1 })
      .skip(skip)
      .limit(Number(limit));

    const totalItems = await WebBlog.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / Number(limit));

    res.status(200).json(
      new ApiResponse(
        200,
        { result: blogs, pagination: { totalItems, totalPages, currentPage: Number(page), itemsPerPage: Number(limit) } },
        "Blogs fetched successfully"
      )
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching blogs",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET single blog by ID
 */
export const getBlogById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const blog = await WebBlog.findById(id);

    if (!blog) {
      res.status(404).json({
        success: false,
        message: "Blog not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: blog,
      message: "Blog fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching blog",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET blog by slug
 */
export const getBlogBySlug = async (req: Request, res: Response): Promise<void> => {
  try {
    const { slug } = req.params;
    const blog = await WebBlog.findOne({ slug, isActive: true });

    if (!blog) {
      res.status(404).json({
        success: false,
        message: "Blog not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: blog,
      message: "Blog fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching blog",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * CREATE new blog
 */
export const createBlog = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, slug, description, content, category, imageUrl, readTime, isFeature, displayOrder } = req.body;

    if (!title || !slug || !description || !content || !category) {
      res.status(400).json({
        success: false,
        message: "Title, slug, description, content, and category are required",
      });
      return;
    }

    // Check if slug already exists
    const existingBlog = await WebBlog.findOne({ slug });
    if (existingBlog) {
      res.status(400).json({
        success: false,
        message: "Slug already exists",
      });
      return;
    }

    const newBlog = new WebBlog({
      title,
      slug: slug.toLowerCase(),
      description,
      content,
      category,
      imageUrl,
      readTime: readTime || 5,
      isFeature: isFeature || false,
      displayOrder: displayOrder || 0,
    });

    await newBlog.save();

    res.status(201).json({
      success: true,
      data: newBlog,
      message: "Blog created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating blog",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE blog
 */
export const updateBlog = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, slug, description, content, category, imageUrl, readTime, isActive, isFeature, displayOrder } = req.body;

    const blog = await WebBlog.findByIdAndUpdate(
      id,
      {
        title,
        slug: slug?.toLowerCase(),
        description,
        content,
        category,
        imageUrl,
        readTime,
        isActive,
        isFeature,
        displayOrder,
      },
      { new: true, runValidators: true }
    );

    if (!blog) {
      res.status(404).json({
        success: false,
        message: "Blog not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: blog,
      message: "Blog updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating blog",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * DELETE blog
 */
export const deleteBlog = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const blog = await WebBlog.findByIdAndDelete(id);

    if (!blog) {
      res.status(404).json({
        success: false,
        message: "Blog not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Blog deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting blog",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * TOGGLE blog active status
 */
export const toggleBlogStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const blog = await WebBlog.findById(id);

    if (!blog) {
      res.status(404).json({
        success: false,
        message: "Blog not found",
      });
      return;
    }

    blog.isActive = !blog.isActive;
    await blog.save();

    res.status(200).json({
      success: true,
      data: blog,
      message: "Blog status toggled successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error toggling blog status",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * TOGGLE blog feature status
 */
export const toggleBlogFeature = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const blog = await WebBlog.findById(id);

    if (!blog) {
      res.status(404).json({
        success: false,
        message: "Blog not found",
      });
      return;
    }

    blog.isFeature = !blog.isFeature;
    await blog.save();

    res.status(200).json({
      success: true,
      data: blog,
      message: "Blog feature status toggled successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error toggling blog feature status",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
