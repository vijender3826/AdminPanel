import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import Influencer from "../../modals/influencer.model";
import { Request, Response, NextFunction } from "express";
import { User, UserRole, UserStatus } from "../../modals/user.model";
import { CommonService } from "../../services/common.services";
import mongoose from "mongoose";
import { AdminRole } from "../../modals/admin.model";
import { paginateModel } from "../../utils/helper";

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

const influencerService = new CommonService(Influencer);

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

  // website handling for user
  if (body.userWebsite !== undefined && body.userWebsite !== null) {
    updates.website = body.userWebsite;
  } else if (body.website !== undefined && body.website !== null) {
    updates.website = body.website;
  }

  const avatarInput = body.profilePicture ?? body.avatar;
  const avatarValue = resolveUploadValue(avatarInput);
  if (avatarValue !== undefined) updates.avatar = avatarValue;

  const heroValue = resolveUploadValue(body.heroImage);
  if (heroValue !== undefined) updates.heroImage = heroValue;
  return updates;
};

const parseJsonObject = (input: any): Record<string, any> | undefined => {
  if (input === undefined || input === null) return undefined;
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return undefined;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
      return undefined;
    } catch {
      return undefined;
    }
  }

  if (typeof input === "object" && !Array.isArray(input)) {
    return input as Record<string, any>;
  }

  return undefined;
};

const normalizeNonNegativeNumber = (value: unknown, fallback: number) => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return parsed;
};

const normalizeBoolean = (value: unknown, fallback: boolean) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) return true;
    if (["false", "0", "no", "off"].includes(normalized)) return false;
  }
  return fallback;
};

const buildSearchMatch = (searchText: string, searchKeys?: string) => {
  const normalizedSearch = String(searchText || "").trim();
  if (!normalizedSearch) return undefined;

  const normalizedKeys = String(searchKeys || "name,username,bio,location,niches")
    .split(",")
    .map((key) => key.trim().toLowerCase())
    .filter(Boolean);

  if (!normalizedKeys.length) return undefined;

  const regex = new RegExp(normalizedSearch, "i");
  const conditions: any[] = [];

  if (normalizedKeys.includes("name")) {
    conditions.push({
      $expr: {
        $regexMatch: {
          input: {
            $concat: [
              { $ifNull: ["$user.firstName", ""] },
              " ",
              { $ifNull: ["$user.lastName", ""] },
            ],
          },
          regex: normalizedSearch,
          options: "i",
        },
      },
    });
  }

  if (normalizedKeys.includes("username")) {
    conditions.push({
      $expr: {
        $regexMatch: {
          input: { $ifNull: ["$user.username", ""] },
          regex: normalizedSearch,
          options: "i",
        },
      },
    });
  }

  if (normalizedKeys.includes("bio")) {
    conditions.push({ bio: regex });
  }

  if (normalizedKeys.includes("location")) {
    conditions.push({ "user.location": regex });
  }

  if (normalizedKeys.includes("niches")) {
    conditions.push({ niches: regex });
  }

  return conditions.length ? { $or: conditions } : undefined;
};

const mergeShoutoutPayload = (
  existing: Record<string, any> | undefined,
  incoming: any,
) => {
  const parsed = parseJsonObject(incoming);
  if (!parsed) return existing;

  const current = existing ?? {};
  return {
    ...current,
    price: normalizeNonNegativeNumber(parsed.price, current.price ?? 0),
    deliveryDays: normalizeNonNegativeNumber(
      parsed.deliveryDays,
      current.deliveryDays ?? 0,
    ),
    isEnabled: normalizeBoolean(parsed.isEnabled, current.isEnabled ?? false),
    voiceMinPrice: normalizeNonNegativeNumber(
      parsed.voiceMinPrice,
      current.voiceMinPrice ?? 0,
    ),
    videoMinPrice: normalizeNonNegativeNumber(
      parsed.videoMinPrice,
      current.videoMinPrice ?? 0,
    ),
    textMinPrice: normalizeNonNegativeNumber(
      parsed.textMinPrice,
      current.textMinPrice ?? 0,
    ),
  };
};

// Public profiles never need verification secrets, sync errors or private portfolio posts.
const publicPlatforms = {
  instagram: {
    handle: "$platforms.instagram.handle",
    followers: "$platforms.instagram.followers",
    following: "$platforms.instagram.following",
    posts: "$platforms.instagram.posts",
    isInstagramVerified: "$platforms.instagram.isInstagramVerified",
    isVerified: "$platforms.instagram.isVerified",
    profilePic: "$platforms.instagram.profilePic",
  },
  youtube: "$platforms.youtube",
  facebook: "$platforms.facebook",
};
const publicPortfolio = {
  $filter: {
    input: { $ifNull: ["$portfolio", []] },
    as: "entry",
    cond: { $ne: ["$$entry.visibility", "private"] },
  },
};

export class InfluencerController {
  // --------------------- PUBLIC BROWSE ---------------------
  static async listPublic(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const {
        page = 1,
        limit = 20,
        niche,
        location,
        minFollowers,
        maxFollowers,
        minEngagement,
        top,
        gender,
        search,
        searchkey,
      } = req.query as any;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.max(Number(limit) || 20, 1);
      const skip = (pageNumber - 1) * limitNumber;
      const isTop = ["true", "1", "yes"].includes(String(top).toLowerCase());

      const match: any = { status: "approved" };
      if (niche) match.niches = { $in: Array.isArray(niche) ? niche : [niche] };
      const searchMatch = buildSearchMatch(search, searchkey);
      if (minEngagement)
        match.engagementRate = {
          ...(match.engagementRate || {}),
          $gte: Number(minEngagement),
        };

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
        { $match: { "user.role": "influencer", "user.status": "active" } },
        ...(searchMatch ? [{ $match: searchMatch }] : []),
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
            gender: "$user.gender",
            effectiveFollowers: {
              $let: {
                vars: {
                  topLevelFollowers: { $ifNull: ["$followers", 0] },
                  instagramFollowers: {
                    $ifNull: ["$platforms.instagram.followers", 0],
                  },
                },
                in: {
                  $cond: [
                    { $gt: ["$$topLevelFollowers", 0] },
                    "$$topLevelFollowers",
                    "$$instagramFollowers",
                  ],
                },
              },
            },
          },
        },
      ];

      if (location) {
        pipeline.push({
          $match: {
            "user.location": { $regex: new RegExp(location as string, "i") },
          },
        });
      }

      const normalizedGender = String(gender || "").trim().toLowerCase();
      if (normalizedGender) {
        pipeline.push({
          $match: {
            "user.gender": normalizedGender,
          },
        });
      }

      const followerMatch: any = {};
      if (minFollowers !== undefined && minFollowers !== null && String(minFollowers).trim() !== "") {
        followerMatch.$gte = Number(minFollowers);
      }
      if (maxFollowers !== undefined && maxFollowers !== null && String(maxFollowers).trim() !== "") {
        followerMatch.$lte = Number(maxFollowers);
      }
      if (Object.keys(followerMatch).length) {
        pipeline.push({
          $match: {
            effectiveFollowers: followerMatch,
          },
        });
      }

      pipeline.push({
        $project: {
          _id: 1,
          createdAt: 1,
          bio: 1,
          niches: 1,
          languages: 1,
          platforms: publicPlatforms,
          followers: 1,
          engagementRate: 1,
          shoutout: 1,
          portfolio: publicPortfolio,
          birthdayWishesEnabled: 1,
          status: 1,
          rating: 1,
          reviewCount: 1,
          reviewRating: 1,
          gender: 1,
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

      const [data, totalMeta] = await Promise.all([
        Influencer.aggregate([
          ...pipeline,
          { $sort: sortStage },
          { $skip: skip },
          { $limit: limitNumber },
        ]).exec(),
        Influencer.aggregate([...pipeline, { $count: "totalItems" }]).exec(),
      ]);

      const totalItems = totalMeta?.[0]?.totalItems || 0;
      const itemsPerPage = limitNumber;
      const currentPage = pageNumber;
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            {
              result: data,
              pagination: {
                totalItems,
                totalPages: Math.ceil(totalItems / itemsPerPage) || 0,
                currentPage,
                itemsPerPage,
              },
            },
            "Influencers fetched"
          )
        );
    } catch (error) {
      next(error);
    }
  }

  static async searchPublic(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { q = "", page = 1, limit = 20, gender, searchkey } = req.query as any;
      const regex = new RegExp(String(q), "i");
      const searchMatch = buildSearchMatch(q, searchkey);

      const pipeline: any[] = [
        { $match: { status: "approved" } },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        { $match: { "user.role": "influencer", "user.status": "active" } },
        ...(String(gender || "").trim()
          ? [
              {
                $match: {
                  "user.gender": String(gender).trim().toLowerCase(),
                },
              },
            ]
          : []),
        ...(searchMatch ? [{ $match: searchMatch }] : []),
        {
          $project: {
            _id: 1,
            bio: 1,
            niches: 1,
            languages: 1,
            platforms: publicPlatforms,
            followers: 1,
            effectiveFollowers: 1,
            engagementRate: 1,
            shoutout: 1,
            portfolio: publicPortfolio,
            birthdayWishesEnabled: 1,
            status: 1,
            rating: 1,
            reviewCount: 1,
            reviewRating: 1,
            gender: "$user.gender",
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
        { $skip: (Number(page) - 1) * Number(limit) },
        { $limit: Number(limit) },
      ];

      const data = await Influencer.aggregate(pipeline).exec();
      const totalItems = data.length;
      const itemsPerPage = Number(limit) || totalItems || 1;
      const currentPage = Number(page) || 1;
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            {
              result: data,
              pagination: {
                totalItems,
                totalPages: Number(limit) ? Math.ceil(totalItems / itemsPerPage) : 1,
                currentPage,
                itemsPerPage,
              },
            },
            "Influencers fetched"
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
        match._id = new mongoose.Types.ObjectId(id);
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
        { $match: { "user.role": "influencer", "user.status": "active" } },
        {
          $project: {
            _id: 1,
            bio: 1,
            niches: 1,
            languages: 1,
            platforms: publicPlatforms,
            followers: 1,
            engagementRate: 1,
            shoutout: 1,
            portfolio: publicPortfolio,
            birthdayWishesEnabled: 1,
            status: 1,
            rating: 1,
            reviewCount: 1,
            reviewRating: 1,
            gender: "$user.gender",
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

      const doc = await Influencer.aggregate(pipeline).exec();
      if (!doc || !doc.length)
        return res.status(404).json(new ApiError(404, "Influencer not found"));

      return res
        .status(200)
        .json(new ApiResponse(200, doc[0], "Influencer profile fetched"));
    } catch (error) {
      next(error);
    }
  }

  // static async apply(req: Request, res: Response, next: NextFunction) {
  //   try {
  //     const userId = (req as any).user?._id;
  //     if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

  //     const existing = await Influencer.findOne({ userId });
  //     if (existing) {
  //       return res
  //         .status(400)
  //         .json(new ApiError(400, "Influencer application already submitted."));
  //     }

  //     const payload = {
  //       userId,
  //       bio: req.body.bio,
  //       niches: req.body.niches || [],
  //       languages: req.body.languages || [],
  //       platforms: req.body.platforms || {},
  //       portfolio: req.body.portfolio || [],
  //       followers: req.body.followers,
  //       engagementRate: req.body.engagementRate,
  //       shoutout: req.body.shoutout || {},
  //       birthdayWishesEnabled: req.body.birthdayWishesEnabled ?? false,
  //       isApproved: false,
  //       status: "pending" as const,
  //     };

  //     const doc = await Influencer.create(payload);
  //     return res
  //       .status(201)
  //       .json(new ApiResponse(201, doc, "Influencer application submitted"));
  //   } catch (error) {
  //     next(error);
  //   }
  // }

  static async getMyApplication(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

      const doc = await Influencer.findOne({ userId })
        .populate("userId")
        .lean();
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Application not found for this role"));

      const status =
        doc.status ||
        (doc as any).approvalStatus ||
        (doc.isApproved ? "approved" : "pending");

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { role: "influencer", id: doc._id, status, data: doc },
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
      const influencer = await Influencer.findById(id)
        .populate("userId");
      if (!influencer)
        return res.status(404).json(new ApiError(404, "Influencer not found"));

      influencer.isApproved = true;
      influencer.status = "approved";
      await influencer.save();

      const userId = (influencer.userId as any)._id ? (influencer.userId as any)._id.toString() : influencer.userId.toString();
      await setUserRole(userId, UserRole.INFLUENCER);
      await markUserActive(userId, UserRole.INFLUENCER);

      // Re-fetch influencer with updated user data
      const updatedInfluencer = await Influencer.findById(influencer._id)
        .populate("userId");

      return res
        .status(200)
        .json(new ApiResponse(200, updatedInfluencer, "Influencer approved"));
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
        Influencer,
        filter,
        req.query as any,
        undefined,
        { createdAt: -1 },
        { path: "userId" }
      );
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Influencer applications fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async listPending(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "pending";
    return InfluencerController.list(req, res, next);
  }

  static async listApproved(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "approved";
    return InfluencerController.list(req, res, next);
  }

  static async listRejected(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "rejected";
    return InfluencerController.list(req, res, next);
  }

  static async listSuspended(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "suspended";
    return InfluencerController.list(req, res, next);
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
      const status = InfluencerController.resolveStatusParam(req);
      const { id } = req.params;

      if (id) {
        const match = mongoose.Types.ObjectId.isValid(id)
          ? { status, $or: [{ _id: id }, { userId: id }] }
          : { status, userId: id };

        const doc = await Influencer.findOne(match)
          .populate("userId")
          .lean();
        if (!doc)
          return res
            .status(404)
            .json(new ApiError(404, "Influencer not found for given status"));
        return res
          .status(200)
          .json(new ApiResponse(200, doc, "Influencer fetched successfully"));
      }

      (req as any).query.status = status;
      return InfluencerController.list(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  static async createByStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const statusParam = InfluencerController.resolveStatusParam(req);
      const userId = (req.body as any)?.userId;
      if (!userId) {
        return res
          .status(400)
          .json(new ApiError(400, "userId is required to create an influencer"));
      }

      const payload: any = { ...req.body, userId, status: statusParam };
      payload.isApproved = statusParam === "approved";

      const doc = await Influencer.create(payload);

      if (statusParam === "approved") {
        await markUserActive(userId.toString(), UserRole.INFLUENCER);
      }

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Influencer created successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async updateByStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const statusParam = InfluencerController.resolveStatusParam(req);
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

      const payload: any = { ...req.body, status: finalStatus };
      payload.isApproved = finalStatus === "approved";

      const match = mongoose.Types.ObjectId.isValid(id)
        ? { $or: [{ _id: id }, { userId: id }] }
        : { userId: id };

      const existing = await Influencer.findOne(match).lean();
      if (!existing) {
        return res.status(404).json(new ApiError(404, "Influencer not found"));
      }

      if (payload.shoutout !== undefined) {
        payload.shoutout = mergeShoutoutPayload(existing.shoutout, payload.shoutout);
      }

      const updated = await Influencer.findOneAndUpdate(match, payload, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        return res.status(404).json(new ApiError(404, "Influencer not found"));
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
        await markUserActive(updated.userId.toString(), UserRole.INFLUENCER);
      }

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Influencer updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async removeByStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      InfluencerController.resolveStatusParam(req);
      const { id } = req.params;
      if (!id) return res.status(400).json(new ApiError(400, "id is required"));

      const deleted = await Influencer.findByIdAndDelete(id);
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Influencer not found"));

      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Influencer deleted successfully"));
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
      const doc = await Influencer.findById(id)
        .populate("userId")
        .lean();
      if (!doc)
        return res.status(404).json(new ApiError(404, "Influencer not found"));

      res
        .status(200)
        .json(new ApiResponse(200, doc, "Influencer application fetched"));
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
      const existing = await Influencer.findById(id).lean();
      if (!existing)
        return res.status(404).json(new ApiError(404, "Influencer not found"));

      const payload = req.body ?? {};
      if (payload.status && typeof payload.status === "string")
        payload.status = payload.status.toLowerCase();
      if (payload.userStatus && typeof payload.userStatus === "string")
        payload.userStatus = payload.userStatus.toLowerCase();
      if (payload.shoutout !== undefined) {
        payload.shoutout = mergeShoutoutPayload(existing.shoutout, payload.shoutout);
      }
      const updated = await Influencer.findByIdAndUpdate(id, payload, {
        new: true,
        runValidators: true,
      });
      if (!updated)
        return res.status(404).json(new ApiError(404, "Influencer not found"));

      if (payload.status === "approved") {
        updated.isApproved = true;
        await updated.save();
        if (isAdminRole((req as any).user?.role)) {
          await markUserActive(updated.userId.toString(), UserRole.INFLUENCER);
        }
      } else if (payload.status && payload.status !== "approved") {
        updated.isApproved = false;
        await updated.save();
      }

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Influencer updated successfully"));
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
      const deleted = await Influencer.findByIdAndDelete(id);
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Influencer not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Influencer deleted successfully"));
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
      if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

      const payload = req.body ?? {};
      
      // Prevent non-admin users from updating status
      if ((payload.status || payload.isApproved) && !isAdminRole((req as any).user?.role)) {
        return res.status(403).json(new ApiError(403, "You cannot update influencer status. Only admins can approve/reject influencers."));
      }
      
      const existing = await Influencer.findOne({ userId }).lean();
      if (!existing)
        return res
          .status(404)
          .json(new ApiError(404, "Influencer not found"));

      if (payload.shoutout !== undefined) {
        payload.shoutout = mergeShoutoutPayload(existing.shoutout, payload.shoutout);
      }

      const updated = await Influencer.findOneAndUpdate(
        { userId },
        payload,
        { new: true, runValidators: true }
      )
        .populate("userId");
      
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Influencer updated successfully"));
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
      if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

      const deleted = await Influencer.findOneAndDelete({ userId })
        .populate("userId");
      if (!deleted)
        return res
          .status(404)
          .json(new ApiError(404, "Influencer not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Influencer deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  // Add portfolio item
  static async addPortfolio(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));
      console.log("body : ", req.body);
      // Check if user has influencer profile
      const influencer = await Influencer.findOne({ userId });
      if (!influencer) {
        return res
          .status(404)
          .json(new ApiError(404, "Influencer profile not found. Please apply first."));
      }

      // Get file URL from uploaded file or request body
      let fileUrl: string | undefined;
      const uploadedFile = req.body?.file || req.body?.portfolio;
      
      if (uploadedFile) {
        // Handle uploaded file (from S3 middleware)
        if (Array.isArray(uploadedFile)) {
          // S3 middleware returns array of objects with url property
          const firstFile = uploadedFile[0];
          if (firstFile) {
            fileUrl = typeof firstFile === "object" ? firstFile.url : firstFile;
          }
        } else if (typeof uploadedFile === "object" && uploadedFile.url) {
          fileUrl = uploadedFile.url;
        } else if (typeof uploadedFile === "string") {
          fileUrl = uploadedFile;
        }
      } else if (req.body.url) {
        // Use URL from request body (direct URL provided)
        fileUrl = req.body.url;
      }

      if (!fileUrl) {
        return res
          .status(400)
          .json(new ApiError(400, "File URL or file upload is required"));
      }

      // Determine file type from mimetype or extension
      let fileType: "image" | "video" = "image";
      if (req.body.type) {
        fileType = req.body.type === "video" ? "video" : "image";
      } else if (uploadedFile) {
        const mimetype = Array.isArray(uploadedFile)
          ? uploadedFile[0]?.mimetype
          : uploadedFile?.mimetype;
        if (mimetype) {
          fileType = mimetype.startsWith("video/") ? "video" : "image";
        } else {
          // Check file extension
          const url = typeof fileUrl === "string" ? fileUrl : "";
          const ext = url.split(".").pop()?.toLowerCase();
          const videoExts = ["mp4", "mov", "avi", "mkv", "webm", "flv", "wmv"];
          fileType = videoExts.includes(ext || "") ? "video" : "image";
        }
      }

      // Build portfolio item
      const portfolioItem: any = {
        url: fileUrl,
        type: fileType,
        caption: req.body.caption,
        title: req.body.title,
        contentCategory: req.body.contentCategory?.toLowerCase(),
        contentStyle: req.body.contentStyle?.toLowerCase(),
        shortBio: req.body.shortBio,
        collabType: req.body.collabType?.toLowerCase(),
        visibility: req.body.visibility || "public",
        portfolioType: req.body.portfolioType || "video",
      };

      // Handle collaboration info
      if (req.body.collaborationInfo) {
        if (typeof req.body.collaborationInfo === "string") {
          try {
            portfolioItem.collaborationInfo = JSON.parse(req.body.collaborationInfo);
          } catch {
            // If not JSON, treat as description
            portfolioItem.collaborationInfo = {
              description: req.body.collaborationInfo,
            };
          }
        } else {
          portfolioItem.collaborationInfo = {
            brandName: req.body.collaborationInfo?.brandName,
            brandUrl: req.body.collaborationInfo?.brandUrl,
            description: req.body.collaborationInfo?.description,
          };
        }
      }

      console.log("Final Portfolio Item to be added:", portfolioItem);
      // Add portfolio item to array
      if (!influencer.portfolio) {
        influencer.portfolio = [];
      }
      influencer.portfolio.push(portfolioItem);
      await influencer.save();

      return res
        .status(201)
        .json(
          new ApiResponse(
            201,
            { portfolio: influencer.portfolio },
            "Portfolio item added successfully"
          )
        );
    } catch (error: any) {
      next(error);
    }
  }

  static async removePortfolio(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const influencer = await Influencer.findOne({ userId });
      if (!influencer) {
        return res
          .status(404)
          .json(new ApiError(404, "Influencer profile not found."));
      }

      const normalizeValue = (value: any) => {
        if (typeof value === "string") return value;
        if (Array.isArray(value)) return value[0];
        return undefined;
      };

      const itemId = normalizeValue(req.params?.id) ||
        normalizeValue(req.body?.id) ||
        normalizeValue(req.body?.portfolioId) ||
        normalizeValue(req.body?.itemId) ||
        normalizeValue(req.query?.id) ||
        normalizeValue(req.query?.portfolioId) ||
        normalizeValue(req.query?.itemId);
      const url = normalizeValue(req.body?.url) || normalizeValue(req.query?.url);

      if (!itemId && !url) {
        return res.status(400).json(
          new ApiError(400, "Provide portfolio id, portfolioId, itemId, or url")
        );
      }

      const portfolio = Array.isArray(influencer.portfolio) ? influencer.portfolio : [];
      const itemIndex = portfolio.findIndex((entry: any) => {
        const entryId = entry?._id?.toString();
        return entryId === itemId || entry?.url === itemId || entry?.url === url;
      });

      if (itemIndex === -1) {
        return res.status(404).json(new ApiError(404, "Portfolio item not found"));
      }

      portfolio.splice(itemIndex, 1);
      influencer.portfolio = portfolio;
      await influencer.save();

      return res.status(200).json(
        new ApiResponse(200, { portfolio }, "Portfolio item removed successfully")
      );
    } catch (error: any) {
      next(error);
    }
  }
}
