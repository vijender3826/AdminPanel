import mongoose from "mongoose";
import Kyc from "../../modals/kyc.model";
import ApiError from "../../utils/ApiError";
import Brand from "../../modals/brand.model";
import ApiResponse from "../../utils/ApiResponse";
import { paginateModel } from "../../utils/helper";
import { AdminRole } from "../../modals/admin.model";
import { Request, Response, NextFunction } from "express";
import { CommonService } from "../../services/common.services";
import { User, UserRole, UserStatus } from "../../modals/user.model";

const resolveUploadValue = (input: any): string | undefined => {
  if (input === undefined || input === null) return undefined;
  if (Array.isArray(input)) {
    if (input.length === 0) return undefined;
    const first = input[0];
    if (!first) return undefined;
    if (typeof first === "string") return first;
    if (typeof first === "object") {
      if ("url" in first) return (first as any).url ?? "";
      if ("location" in first) return (first as any).location ?? "";
      if ("path" in first) return (first as any).path ?? "";
    }
    return undefined;
  }
  if (typeof input === "object") {
    if ("url" in input) return (input as any).url ?? "";
    if ("location" in input) return (input as any).location ?? "";
    if ("path" in input) return (input as any).path ?? "";
  }
  if (typeof input === "string") return input.trim();
  return undefined;
};

const setUserRole = async (userId: string, role: UserRole) => {
  await User.updateOne({ _id: userId }, { $set: { role } }).exec();
};

const brandService = new CommonService(Brand);

const normalizeBrandPayload = (body: Record<string, any>) => {
  const payload = { ...body };
  if (body.brandWebsite !== undefined && body.brandWebsite !== null) {
    payload.website = body.brandWebsite;
  }
  return payload;
};

const collectUserUpdates = (body: Record<string, any>) => {
  const updates: Record<string, any> = {};
  [
    "firstName",
    "lastName",
    "username",
    "mobile",
    "email",
    "countryCode",
    "avatar",
    "heroImage",
    "bio",
    "headline",
    "location",
    "gender",
    "interests",
    "social",
  ].forEach((field) => {
    if (body[field] !== undefined && body[field] !== null) {
      updates[field] = body[field];
    }
  });

  // Prefer explicit userWebsite for the user profile; fall back to website only if it wasn't meant for brand
  if (body.userWebsite !== undefined && body.userWebsite !== null) {
    updates.website = body.userWebsite;
  } else if (
    body.brandWebsite === undefined &&
    body.website !== undefined &&
    body.website !== null
  ) {
    updates.website = body.website;
  }

  const avatarInput = body.profilePicture ?? body.avatar;
  const avatarValue = resolveUploadValue(avatarInput);
  if (avatarValue !== undefined) updates.avatar = avatarValue;

  const heroValue = resolveUploadValue(body.heroImage);
  if (heroValue !== undefined) updates.heroImage = heroValue;
  return updates;
};

const findBrandByIdOrUserId = async (id: string) => {
  let query = Brand.findById(id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    query = Brand.findOne({ userId: id });
  }
  return query.populate("userId").exec();
};

const isAdminRole = (role: any) =>
  role === AdminRole.ADMIN ||
  role === AdminRole.SUPER_ADMIN ||
  role === AdminRole.SUB_ADMIN ||
  role === AdminRole.SUPPORT_ADMIN;

const markUserActive = async (userId: string, role: UserRole) => {
  await setUserRole(userId, role);
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        status: UserStatus.ACTIVE,
        verificationStatus: "verified",
      },
    }
  ).exec();
};

export class BrandController {
  static async listPublic(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const {
        page = 1,
        limit = 20,
        q = "",
        industry,
        location,
        top,
      } = req.query as any;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.max(Number(limit) || 20, 1);
      const skip = (pageNumber - 1) * limitNumber;
      const regex = q ? new RegExp(String(q), "i") : null;
      const isTop = ["true", "1", "yes"].includes(String(top).toLowerCase());
      const industryNameSearch =
        industry && !mongoose.Types.ObjectId.isValid(String(industry))
          ? String(industry)
          : "";

      const match: any = { status: "approved" };
      if (industry) {
        if (mongoose.Types.ObjectId.isValid(String(industry))) {
          match.industry = new mongoose.Types.ObjectId(String(industry));
        }
      }

      const pipeline: any[] = [
        { $match: match },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        { $match: { "user.role": "brand", "user.status": "active" } },
        {
          $lookup: {
            from: "industries",
            localField: "industry",
            foreignField: "_id",
            as: "industryDoc",
          },
        },
        { $unwind: { path: "$industryDoc", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "testimonials",
            let: { userEmail: "$user.email" },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ["$email", "$$userEmail"] },
                  isActive: true,
                },
              },
              { $project: { rating: 1 } },
            ],
            as: "reviews",
          },
        },
        {
          $addFields: {
            reviewCount: { $size: { $ifNull: ["$reviews", []] } },
            reviewRating: { $ifNull: [{ $avg: "$reviews.rating" }, 0] },
            rating: {
              $ifNull: ["$user.rating", { $ifNull: [{ $avg: "$reviews.rating" }, 0] }],
            },
          },
        },
      ];

      if (location) {
        pipeline.push({
          $match: { "user.location": { $regex: new RegExp(String(location), "i") } },
        });
      }

      const dynamicOr: any[] = [];
      if (regex) {
        dynamicOr.push(
          { companyName: regex },
          { companyBio: regex },
          { "user.firstName": regex },
          { "user.lastName": regex },
          { "user.username": regex },
          { "industryDoc.name": regex }
        );
      }

      if (industryNameSearch) {
        dynamicOr.push({
          "industryDoc.name": { $regex: new RegExp(industryNameSearch, "i") },
        });
      }

      if (dynamicOr.length > 0) {
        pipeline.push({ $match: { $or: dynamicOr } });
      }

      pipeline.push({
        $project: {
          _id: 1,
          createdAt: 1,
          companyName: 1,
          logo: 1,
          website: 1,
          companyBio: 1,
          rating: 1,
          reviewCount: 1,
          reviewRating: 1,
          address: {
            city: "$address.city",
            state: "$address.state",
            country: "$address.country",
          },
          industry: {
            _id: "$industryDoc._id",
            name: "$industryDoc.name",
          },
          name: {
            $trim: {
              input: {
                $concat: [
                  { $ifNull: ["$user.firstName", ""] },
                  " ",
                  { $ifNull: ["$user.lastName", ""] },
                ],
              },
            },
          },
          avatar: "$user.avatar",
          location: "$user.location",
          username: "$user.username",
        },
      });

      const sortStage = isTop
        ? { rating: -1, reviewCount: -1, reviewRating: -1, createdAt: -1 }
        : { createdAt: -1 };

      const [result, totalMeta] = await Promise.all([
        Brand.aggregate([
          ...pipeline,
          { $sort: sortStage },
          { $skip: skip },
          { $limit: limitNumber },
        ]).exec(),
        Brand.aggregate([...pipeline, { $count: "totalItems" }]).exec(),
      ]);

      const totalItems = totalMeta?.[0]?.totalItems || 0;
      const totalPages = Math.ceil(totalItems / limitNumber) || 0;

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result,
            pagination: {
              totalItems,
              totalPages,
              currentPage: pageNumber,
              itemsPerPage: limitNumber,
            },
          },
          "Public brands fetched"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  static async getPublicById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      const match: any = { status: "approved" };

      if (mongoose.Types.ObjectId.isValid(id)) {
        const objectId = new mongoose.Types.ObjectId(id);
        match.$or = [{ _id: objectId }, { userId: objectId }];
      } else {
        match.userId = id;
      }

      const pipeline: any[] = [
        { $match: match },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        { $match: { "user.role": "brand", "user.status": "active" } },
        {
          $lookup: {
            from: "industries",
            localField: "industry",
            foreignField: "_id",
            as: "industryDoc",
          },
        },
        { $unwind: { path: "$industryDoc", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            companyName: 1,
            logo: 1,
            website: 1,
            companyBio: 1,
            address: {
              city: "$address.city",
              state: "$address.state",
              country: "$address.country",
            },
            industry: {
              _id: "$industryDoc._id",
              name: "$industryDoc.name",
            },
            name: {
              $trim: {
                input: {
                  $concat: [
                    { $ifNull: ["$user.firstName", ""] },
                    " ",
                    { $ifNull: ["$user.lastName", ""] },
                  ],
                },
              },
            },
            avatar: "$user.avatar",
            location: "$user.location",
            username: "$user.username",
          },
        },
      ];

      const doc = await Brand.aggregate(pipeline).exec();
      if (!doc || !doc.length) {
        return res.status(404).json(new ApiError(404, "Brand not found"));
      }

      return res
        .status(200)
        .json(new ApiResponse(200, doc[0], "Public brand fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async apply(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const existing = await Brand.findOne({ userId });
      if (existing) {
        return res
          .status(400)
          .json(new ApiError(400, "Brand application already submitted."));
      }

      const brandPayload: any = {
        userId,
        companyName: req.body.companyName,
        website: req.body.website,
        industry: req.body.industry,
        companyBio: req.body.companyBio,
        gstin: req.body.gstin,
        pan: req.body.pan,
        msme: req.body.msme,
        address: req.body.address,
        status: "pending",
      };

      // Handle file uploads - extract URL from file objects
      const uploadFields = ["profilePicture", "heroImage", "logo", "registrationDoc", "gstDocument", "panDocument", "msmeDocument", "incorporationCertificate", "businessLicense"];
      
      uploadFields.forEach((field) => {
        const fieldValue = req.body[field];
        
        // If it's an array of file objects, extract the URL
        if (Array.isArray(fieldValue) && fieldValue.length > 0) {
          const file = fieldValue[0];
          
          // Extract URL - files from S3 middleware have .url property
          let url = null;
          if (file && typeof file === "object") {
            if (file.url) {
              url = file.url;
            } else if (file.location) {
              url = file.location;
            }
          } else if (typeof file === "string") {
            url = file;
          }
          
          if (url) {
            brandPayload[field] = url;
          }
        } 
        // If it's already a string, keep it
        else if (typeof fieldValue === "string" && fieldValue.trim()) {
          brandPayload[field] = fieldValue;
        }
      });

      const brand = await Brand.create(brandPayload);

      // Set user role to BRAND
      await setUserRole(userId, UserRole.BRAND);

      if (Array.isArray(req.body.documents) && req.body.documents.length) {
        await Kyc.create({
          userId,
          ownerType: "brand",
          status: "pending",
          documents: req.body.documents,
        });
      }

      return res
        .status(201)
        .json(new ApiResponse(201, brand, "Brand application submitted"));
    } catch (error) {
      next(error);
    }
  }

  static async getMyApplication(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const doc = await Brand.findOne({ userId }).lean();
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Application not found for this role"));

      const status =
        doc.status ||
        (doc as any).approvalStatus ||
        ((doc as any).isApproved ? "approved" : "pending");

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { role: "brand", id: doc._id, status, data: doc },
            "Application fetched"
          )
        );
    } catch (error) {
      next(error);
    }
  }

  static async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const brand = await findBrandByIdOrUserId(id);
      if (!brand)
        return res.status(404).json(new ApiError(404, "Brand not found"));

      brand.status = "approved";
      await brand.save();

      const userIdValue = (brand.userId as any)._id ? (brand.userId as any)._id : brand.userId;
      await Kyc.updateMany(
        { userId: userIdValue, ownerType: "brand" },
        { status: "approved" }
      );

      const userId = (brand.userId as any)._id ? (brand.userId as any)._id.toString() : brand.userId.toString();
      await setUserRole(userId, UserRole.BRAND);
      await markUserActive(userId, UserRole.BRAND);

      // Re-fetch brand with updated user data
      const updatedBrand = await Brand.findById(brand._id).populate("userId");

      return res
        .status(200)
        .json(new ApiResponse(200, updatedBrand, "Brand approved"));
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      const payload = req.body ?? {};
      if (payload.status && typeof payload.status === "string")
        payload.status = payload.status.toLowerCase();
      if (payload.userStatus && typeof payload.userStatus === "string")
        payload.userStatus = payload.userStatus.toLowerCase();

      const uploadFields = [
        "profilePicture",
        "heroImage",
        "logo",
        "registrationDoc",
        "gstDocument",
        "panDocument",
        "msmeDocument",
        "incorporationCertificate",
        "businessLicense",
      ];

      uploadFields.forEach((field) => {
        const resolvedValue = resolveUploadValue(payload[field]);
        if (resolvedValue !== undefined) {
          payload[field] = resolvedValue;
        } else if (payload[field] !== undefined) {
          delete payload[field];
        }
      });

      const existing = await findBrandByIdOrUserId(id);
      if (!existing)
        return res.status(404).json(new ApiError(404, "Brand not found"));

      const updated = await Brand.findByIdAndUpdate(existing._id, payload, {
        new: true,
        runValidators: true,
      });
      if (!updated)
        return res.status(404).json(new ApiError(404, "Brand not found"));

      // If admin marks approved, add role to user
      if (
        payload.status === "approved" &&
        isAdminRole((req as any).user?.role)
      ) {
        await markUserActive(updated.userId.toString(), UserRole.BRAND);
      }

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Brand updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async updateSelf(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const payload = req.body ?? {};
      console.log("starting payload" , payload)
      
      // Prevent non-admin users from updating status
      if (payload.status && !isAdminRole((req as any).user?.role)) {
        return res.status(403).json(new ApiError(403, "You cannot update brand status. Only admins can approve/reject brands."));
      }

      // Handle file uploads - extract URL from file objects
      const uploadFields = ["profilePicture", "heroImage", "logo", "registrationDoc", "gstDocument", "panDocument", "msmeDocument", "incorporationCertificate", "businessLicense"];
      
      // Create a new object to hold processed files
      const processedPayload = { ...payload };
      
      uploadFields.forEach((field) => {
        const fieldValue = processedPayload[field];
        console.log(`Processing field: ${field}, value type: ${Array.isArray(fieldValue) ? 'array' : typeof fieldValue}`);
        
        // If it's an array of file objects, extract the URL
        if (Array.isArray(fieldValue) && fieldValue.length > 0) {
          const file = fieldValue[0];
          console.log(`File object for ${field}:`, file);
          
          // Extract URL - files from S3 middleware have .url property
          let url = null;
          if (file && typeof file === "object") {
            if (file.url) {
              url = file.url;
            } else if (file.location) {
              url = file.location;
            }
          } else if (typeof file === "string") {
            url = file;
          }
          
          if (url) {
            console.log(`✅ Successfully extracted URL for ${field}: ${url}`);
            processedPayload[field] = url;
          } else {
            console.log(`❌ Could not extract URL for ${field}, deleting field`);
            delete processedPayload[field];
          }
        } 
        // If it's already a string, keep it
        else if (typeof fieldValue === "string" && fieldValue.trim()) {
          console.log(`✅ ${field} is already a URL string`);
          processedPayload[field] = fieldValue;
        }
        // Otherwise, delete empty/undefined fields
        else if (fieldValue !== undefined && fieldValue !== null) {
          console.log(`⚠️ Deleting ${field} - unexpected type or empty`);
          delete processedPayload[field];
        }
      });
      console.log("processed payload", processedPayload)

      // Normalize brand payload
      const updated = await Brand.findOneAndUpdate({ userId }, processedPayload, {
        new: true,
        runValidators: true,
      }).populate("industry", "name");

      console.log("updated", updated)

      if (!updated)
        return res.status(404).json(new ApiError(404, "Brand not found"));
      
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Brand updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async remove(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      const existing = await findBrandByIdOrUserId(id);
      if (!existing)
        return res.status(404).json(new ApiError(404, "Brand not found"));

      const deleted = await Brand.findByIdAndDelete(existing._id);
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Brand not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Brand deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async removeSelf(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const deleted = await Brand.findOneAndDelete({ userId });
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Brand not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Brand deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async getById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      const brandDoc = await findBrandByIdOrUserId(id);
      const brand = brandDoc?.toObject
        ? brandDoc.toObject({ virtuals: false })
        : brandDoc;
      if (!brand)
        return res.status(404).json(new ApiError(404, "Brand not found"));

      res
        .status(200)
        .json(new ApiResponse(200, brand, "Brand application fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async list(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const statusFilter = req.query.status as string | undefined;
      const filter: any = {};
      if (statusFilter) filter.status = statusFilter;

      const result = await paginateModel(
        Brand,
        filter,
        req.query as any,
        undefined,
        { createdAt: -1 },
        { path: "userId" }
      );
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Brand applications fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req.body as any)?.userId;
      if (!userId) {
        return res
          .status(400)
          .json(new ApiError(400, "userId is required to create a brand"));
      }

      const statusRaw = (req.body as any)?.status;
      const status = statusRaw ? String(statusRaw).toLowerCase() : "pending";
      const payload: any = {
        ...normalizeBrandPayload(req.body),
        userId,
        status,
      };

      // Handle file uploads - extract URL from file objects
      const uploadFields = ["profilePicture", "heroImage", "logo", "registrationDoc", "gstDocument", "panDocument", "msmeDocument", "incorporationCertificate", "businessLicense"];
      
      uploadFields.forEach((field) => {
        const fieldValue = req.body[field];
        
        // If it's an array of file objects, extract the URL
        if (Array.isArray(fieldValue) && fieldValue.length > 0) {
          const file = fieldValue[0];
          
          // Extract URL - files from S3 middleware have .url property
          let url = null;
          if (file && typeof file === "object") {
            if (file.url) {
              url = file.url;
            } else if (file.location) {
              url = file.location;
            }
          } else if (typeof file === "string") {
            url = file;
          }
          
          if (url) {
            payload[field] = url;
          }
        } 
        // If it's already a string, keep it
        else if (typeof fieldValue === "string" && fieldValue.trim()) {
          payload[field] = fieldValue;
        }
      });

      const brand = await Brand.create(payload);

      if (status === "approved") {
        await markUserActive(userId.toString(), UserRole.BRAND);
      }

      return res
        .status(201)
        .json(new ApiResponse(201, brand, "Brand created successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async listPending(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "pending";
    return BrandController.list(req, res, next);
  }

  static async listApproved(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "approved";
    return BrandController.list(req, res, next);
  }

  static async listRejected(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "rejected";
    return BrandController.list(req, res, next);
  }

  static async listSuspended(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "suspended";
    return BrandController.list(req, res, next);
  }

  private static resolveStatusParam(req: Request) {
    const statusParam = String((req.params as any).status || "").toLowerCase();
    const allowed = ["pending", "approved", "rejected", "suspended"];
    if (!allowed.includes(statusParam)) {
      throw new ApiError(400, "Invalid status provided");
    }
    return statusParam;
  }

  static async listByStatusParam(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const status = BrandController.resolveStatusParam(req);
      const { id } = req.params;

      if (id) {
        const match = mongoose.Types.ObjectId.isValid(id)
          ? { status, $or: [{ _id: id }, { userId: id }] }
          : { status, userId: id };

        const doc = await Brand.findOne(match).populate("userId").lean();
        if (!doc)
          return res
            .status(404)
            .json(new ApiError(404, "Brand not found for given status"));
        return res
          .status(200)
          .json(new ApiResponse(200, doc, "Brand fetched successfully"));
      }

      (req as any).query.status = status;
      return BrandController.list(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  static async createByStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const statusParam = BrandController.resolveStatusParam(req);
      const userId = (req.body as any)?.userId;
      if (!userId) {
        return res
          .status(400)
          .json(new ApiError(400, "userId is required to create a brand"));
      }

      const payload: any = { ...req.body, userId, status: statusParam };

      // Handle file uploads - extract URL from file objects
      const uploadFields = ["profilePicture", "heroImage", "logo", "registrationDoc", "gstDocument", "panDocument", "msmeDocument", "incorporationCertificate", "businessLicense"];
      
      uploadFields.forEach((field) => {
        const fieldValue = req.body[field];
        
        // If it's an array of file objects, extract the URL
        if (Array.isArray(fieldValue) && fieldValue.length > 0) {
          const file = fieldValue[0];
          
          // Extract URL - files from S3 middleware have .url property
          let url = null;
          if (file && typeof file === "object") {
            if (file.url) {
              url = file.url;
            } else if (file.location) {
              url = file.location;
            }
          } else if (typeof file === "string") {
            url = file;
          }
          
          if (url) {
            payload[field] = url;
          }
        } 
        // If it's already a string, keep it
        else if (typeof fieldValue === "string" && fieldValue.trim()) {
          payload[field] = fieldValue;
        }
      });

      const brand = await Brand.create(payload);

      if (statusParam === "approved") {
        await markUserActive(userId.toString(), UserRole.BRAND);
      }

      return res
        .status(201)
        .json(new ApiResponse(201, brand, "Brand created successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async updateByStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const statusParam = BrandController.resolveStatusParam(req);
      const bodyStatusRaw = req.body.status as string | undefined;
      const bodyStatus = bodyStatusRaw
        ? String(bodyStatusRaw).toLowerCase()
        : undefined;

      const allowed = ["pending", "approved", "rejected", "suspended"];
      if (bodyStatus && !allowed.includes(bodyStatus)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid status provided in body"));
      }

      const finalStatus = (bodyStatus as any) || statusParam;
      const { id } = req.params;
      if (!id) return res.status(400).json(new ApiError(400, "id is required"));

      const userStatus = req.body.userStatus as UserStatus | undefined;
      if (userStatus && !Object.values(UserStatus).includes(userStatus)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid userStatus provided"));
      }

      const payload: any = {
        ...normalizeBrandPayload(req.body),
        status: finalStatus,
      };
      if (payload.userStatus && typeof payload.userStatus === "string")
        payload.userStatus = payload.userStatus.toLowerCase();

      // Handle file uploads - extract URL from file objects
      const uploadFields = ["profilePicture", "heroImage", "logo", "registrationDoc", "gstDocument", "panDocument", "msmeDocument", "incorporationCertificate", "businessLicense"];
      
      uploadFields.forEach((field) => {
        const fieldValue = req.body[field];
        
        // If it's an array of file objects, extract the URL
        if (Array.isArray(fieldValue) && fieldValue.length > 0) {
          const file = fieldValue[0];
          
          // Extract URL - files from S3 middleware have .url property
          let url = null;
          if (file && typeof file === "object") {
            if (file.url) {
              url = file.url;
            } else if (file.location) {
              url = file.location;
            }
          } else if (typeof file === "string") {
            url = file;
          }
          
          if (url) {
            payload[field] = url;
          }
        } 
        // If it's already a string, keep it
        else if (typeof fieldValue === "string" && fieldValue.trim()) {
          payload[field] = fieldValue;
        }
      });
      const match = mongoose.Types.ObjectId.isValid(id)
        ? { $or: [{ _id: id }, { userId: id }] }
        : { userId: id };

      const updated = await Brand.findOneAndUpdate(match, payload, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        return res.status(404).json(new ApiError(404, "Brand not found"));
      }

      // Optional: update linked user basic fields if provided
      const userUpdates = collectUserUpdates(req.body);
      if (Object.keys(userUpdates).length > 0) {
        await User.updateOne({ _id: updated.userId }, { $set: userUpdates });
      }

      if (userStatus) {
        await User.updateOne(
          { _id: updated.userId },
          { $set: { status: userStatus } }
        );
      }

      if (finalStatus === "approved") {
        await markUserActive(updated.userId.toString(), UserRole.BRAND);
      }

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Brand updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async removeByStatus(req: Request, res: Response, next: NextFunction) {
    try {
      BrandController.resolveStatusParam(req);
      const { id } = req.params;
      if (!id) return res.status(400).json(new ApiError(400, "id is required"));

      const deleted = await Brand.findByIdAndDelete(id);
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Brand not found"));

      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Brand deleted successfully"));
    } catch (error) {
      next(error);
    }
  }
}
