import mongoose from "mongoose";
import ApiError from "../../utils/ApiError";
import Brand from "../../modals/brand.model";
import ApiResponse from "../../utils/ApiResponse";
import { paginateModel } from "../../utils/helper";
import { AdminRole } from "../../modals/admin.model";
import { Campaign } from "../../modals/campaign.model";
import { Request, Response, NextFunction } from "express";
import Videographer from "../../modals/videographer.model";
import { CommonService } from "../../services/common.services";
import { User, UserRole, UserStatus } from "../../modals/user.model";
import { CampaignAssignment } from "../../modals/campaignAssignment.model";
import { notifyCampaignActivated } from "../../services/notification.triggers";
import { PlatformPricingSettingsService } from "../../services/platformPricingSettings.service";
import { ContentAccess } from "../../modals/contentAccess.model";
import { ContentAccessService } from "../../services/contentAccess.service";

const campaignService = new CommonService(Campaign);
const videographerService = new CommonService(Videographer);
const assignmentService = new CommonService(CampaignAssignment);

const normalizeArray = (value: any): any[] => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value];
};

const ensureObjectId = (id: string | undefined | null) =>
  id && mongoose.Types.ObjectId.isValid(id)
    ? new mongoose.Types.ObjectId(id)
    : null;

const findVideographerByUser = async (userId: string): Promise<any | null> => {
  return (await Videographer.findOne({ userId }).lean()) as any;
};

const findBrandIdForUser = async (userId: string) => {
  const brand = await Brand.findOne({ userId }).lean();
  return brand?._id ?? null;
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

const ensureOwnership = async (
  req: Request,
  campaignId: string,
  campaignDoc?: any
): Promise<boolean> => {
  const user = (req as any).user;
  const isAdmin = user?.role && Object.values(AdminRole).includes(user.role);
  if (isAdmin) return true;

  const brandId = await findBrandIdForUser(user?._id);
  const videographer: any = await findVideographerByUser(user?._id);
  const doc = campaignDoc || (await Campaign.findById(campaignId).lean());
  if (!doc) return false;

  const isBrandOwner =
    brandId && doc.brand && String(doc.brand) === String(brandId);
  const isVideoOwner =
    videographer &&
    doc.videographerOwner &&
    String(doc.videographerOwner) === String(videographer._id);
  return !!(isBrandOwner || isVideoOwner);
};

const normalizeCampaignType = (value: any) => {
  if (!value) return undefined;
  const raw = String(value).toLowerCase();
  if (["project-based", "project_based", "project"].includes(raw))
    return "project_based";
  return raw;
};

const resolveStatusParam = (req: Request) => {
  const statusParam = String((req.params as any).status || "").toLowerCase();
  const allowed = ["pending", "approved", "rejected", "suspended"];
  if (!allowed.includes(statusParam)) {
    throw new ApiError(400, "Invalid status provided");
  }
  return statusParam;
};

const getViewerId = (req: Request) => {
  const viewerId = (req as any).user?._id;
  return viewerId ? String(viewerId) : null;
};

const getVideographerUnlockCoins = () =>
  PlatformPricingSettingsService.getSnapshot().profileAccess
    .videographerUnlockCoins;

const redactContactFields = (doc: any, isUnlocked: boolean) => {
  if (isUnlocked) {
    return {
      ...doc,
      isUnlocked: true,
    };
  }

  const { email, mobile, phone, ...rest } = doc || {};
  return {
    ...rest,
    isUnlocked: false,
  };
};

const findUnlockedVideographerIds = async (
  viewerId: string | null,
  profileIds: string[]
) => {
  if (!viewerId || profileIds.length === 0) {
    return new Set<string>();
  }

  const accesses = await ContentAccess.find({
    user: viewerId,
    resourceType: "profile",
    resourceId: { $in: profileIds },
  })
    .select("resourceId")
    .lean();

  return new Set(accesses.map((access: any) => String(access.resourceId)));
};

const getPublicVideographerDoc = async (
  profileId: string,
  viewerId: string | null
) => {
  const profile = await fetchProfileWithUser({
    _id: ensureObjectId(profileId),
    status: "approved",
    visibility: "public",
  });

  if (!profile) {
    throw new ApiError(404, "Videographer not found");
  }

  const ownsProfile =
    viewerId && String(profile.userId) === String(viewerId);
  const hasAccess =
    ownsProfile ||
    (viewerId
      ? await ContentAccessService.hasAccess(
          new mongoose.Types.ObjectId(viewerId),
          "profile",
          new mongoose.Types.ObjectId(String(profile._id))
        )
      : false);

  const base = {
    ...profile,
    unlockCoins: getVideographerUnlockCoins(),
  };

  if (hasAccess) {
    return {
      ...base,
      email: profile.email,
      mobile: profile.mobile,
      phone: profile.mobile,
      isUnlocked: true,
    };
  }

  const { email, mobile, phone, ...rest } = base;
  return {
    ...rest,
    isUnlocked: false,
  };
};

const fetchProfileWithUser = async (match: any) => {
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
    // The same helper serves the owner's private editor. Keep its query unchanged.
    ...(match.visibility === "public" ? [{ $match: { "user.role": "videographer", "user.status": "active" } }] : []),
    {
      $project: {
        _id: 1,
        userId: 1,
        bio: 1,
        categories: 1,
        skills: 1,
        portfolio: 1,
        workExperience: 1,
        equipments: 1,
        pricingPackages: 1,
        availability: 1,
        earnings: 1,
        campaignStats: 1,
        status: 1,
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
        username: "$user.username",
        location: "$user.location",
        email: "$user.email",
        mobile: "$user.mobile",
      },
    },
  ];
  const doc = await Videographer.aggregate(pipeline).exec();
  return doc?.[0];
};

export class VideographerController {
  /* ----------------------------- PUBLIC ----------------------------- */
  static async listPublic(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        page = 1,
        limit = 20,
        category,
        skill,
        location,
        minPrice,
        maxPrice,
        top,
      } = req.query as any;
      const pageNumber = Math.max(Number(page) || 1, 1);
      const limitNumber = Math.max(Number(limit) || 20, 1);
      const skip = (pageNumber - 1) * limitNumber;
      const isTop = ["true", "1", "yes"].includes(String(top).toLowerCase());
      const match: any = { status: "approved", visibility: "public" };
      if (category) match.categories = { $in: normalizeArray(category) };
      if (skill) match.skills = { $in: normalizeArray(skill) };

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
        { $match: { "user.role": "videographer", "user.status": "active" } },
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
          $match: {
            "user.location": { $regex: new RegExp(String(location), "i") },
          },
        });
      }

      if (minPrice || maxPrice) {
        const priceMatch: any = {};
        if (minPrice) priceMatch.$gte = Number(minPrice);
        if (maxPrice) priceMatch.$lte = Number(maxPrice);
        pipeline.push({
          $match: { "pricingPackages.price": priceMatch },
        });
      }

      pipeline.push({
        $project: {
          _id: 1,
          createdAt: 1,
          bio: 1,
          categories: 1,
          skills: 1,
          portfolio: 1,
          pricingPackages: 1,
          rating: 1,
          reviewCount: 1,
          reviewRating: 1,
          location: "$user.location",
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
          username: "$user.username",
        },
      });

      const sortStage = isTop
        ? { rating: -1, reviewCount: -1, reviewRating: -1, createdAt: -1 }
        : { createdAt: -1 };

      const [result, totalMeta] = await Promise.all([
        Videographer.aggregate([
          ...pipeline,
          { $sort: sortStage },
          { $skip: skip },
          { $limit: limitNumber },
        ]).exec(),
        Videographer.aggregate([...pipeline, { $count: "totalItems" }]).exec(),
      ]);

      const viewerId = getViewerId(req);
      const unlockedSet = await findUnlockedVideographerIds(
        viewerId,
        result.map((item: any) => String(item._id))
      );
      const resultWithAccess = result.map((item: any) => {
        const ownsProfile = viewerId && String(item.userId) === viewerId;
        const isUnlocked = ownsProfile || unlockedSet.has(String(item._id));
        return redactContactFields(item, isUnlocked);
      });

      const totalItems = totalMeta?.[0]?.totalItems || 0;
      const itemsPerPage = limitNumber;
      const currentPage = pageNumber;

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            result: resultWithAccess,
            pagination: {
              totalItems,
              totalPages: Math.ceil(totalItems / itemsPerPage) || 0,
              currentPage,
              itemsPerPage,
            },
          },
          "Videographers fetched"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  static async getPublicById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const viewerId = getViewerId(req);
      const doc = await getPublicVideographerDoc(id, viewerId);

      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Videographer profile fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async unlockPublicProfile(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const viewerId = getViewerId(req);
      if (!viewerId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      const viewer: any = await User.findById(viewerId).select("role").lean();
      if (!viewer) {
        return res.status(404).json(new ApiError(404, "User not found"));
      }

      const allowedViewerRoles = new Set([
        UserRole.GENERAL_USER,
        UserRole.BRAND,
        UserRole.INFLUENCER,
        UserRole.VIDEOGRAPHER,
      ]);

      if (!allowedViewerRoles.has(viewer.role as UserRole)) {
        return res
          .status(403)
          .json(new ApiError(403, "Only users can unlock profiles"));
      }

      const { id } = req.params;
      const profile: any = await Videographer.findById(id)
        .select("_id userId status")
        .lean();
      if (!profile || profile.status !== "approved") {
        return res
          .status(404)
          .json(new ApiError(404, "Videographer not found"));
      }

      const unlockCoins = getVideographerUnlockCoins();
      if (String(profile.userId) === viewerId) {
        const doc = await getPublicVideographerDoc(id, viewerId);
        return res.status(200).json(
          new ApiResponse(200, doc, "Videographer profile already unlocked")
        );
      }

      const result = await ContentAccessService.unlockResource({
        userId: new mongoose.Types.ObjectId(viewerId),
        resourceType: "profile",
        resourceId: new mongoose.Types.ObjectId(String(profile._id)),
        costCoins: unlockCoins,
        metadata: {
          targetType: "videographer",
          targetProfileId: String(profile._id),
        },
      });

      const doc = await getPublicVideographerDoc(id, viewerId);
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            ...doc,
            alreadyUnlocked: result.alreadyUnlocked,
            unlockCoinsCharged: result.alreadyUnlocked ? 0 : unlockCoins,
            walletBalanceCoins: Number(result.wallet?.balanceCoins || 0),
          },
          result.alreadyUnlocked
            ? "Videographer profile already unlocked"
            : "Videographer profile unlocked successfully"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /* --------------------------- APPLICATION --------------------------- */
  static async apply(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const existing = await Videographer.findOne({ userId });
      if (existing) {
        return res
          .status(400)
          .json(
            new ApiError(400, "Videographer application already submitted.")
          );
      }

      const payload = {
        userId,
        bio: req.body.bio,
        shortBio: req.body.shortBio,
        categories: normalizeArray(req.body.categories || req.body.category),
        portfolio: req.body.portfolio || [],
        workExperience: req.body.workExperience || [],
        equipments: req.body.equipments || [],
        pricingPackages: req.body.pricingPackages || [],
        skills: req.body.skills || [],
        languages: req.body.languages || [],
        contentStyle: req.body.contentStyle,
        availability: req.body.availability || {},
        status: "pending" as const,
      };

      const doc = await Videographer.create(payload);
      await User.updateOne(
        { _id: userId },
        {
          $set: {
            role: UserRole.VIDEOGRAPHER,
            status: UserStatus.PENDING_VERIFICATION,
          },
        }
      );

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Videographer application submitted"));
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

      const doc: any = await Videographer.findOne({ userId }).lean();
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Application not found for this role"));

      const status = doc.status || "pending";
      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { role: "videographer", id: doc._id, status, data: doc },
            "Application fetched"
          )
        );
    } catch (error) {
      next(error);
    }
  }

  static async updateSelf(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const doc = await Videographer.findOne({ userId });
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Videographer profile not found"));

      // Prevent non-admin users from updating status
      if ((req.body as any).status && !isAdminRole((req as any).user?.role)) {
        return res.status(403).json(new ApiError(403, "You cannot update videographer status. Only admins can approve/reject videographers."));
      }

      const updatableFields = [
        "bio",
        "shortBio",
        "categories",
        "portfolio",
        "workExperience",
        "equipments",
        "pricingPackages",
        "skills",
        "languages",
        "contentStyle",
        "availability",
        "campaignStats",
        "earnings",
      ];
      updatableFields.forEach((field) => {
        if ((req.body as any)[field] !== undefined) {
          (doc as any)[field] = (req.body as any)[field];
        }
      });
      await doc.save();

      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Videographer profile updated"));
    } catch (error) {
      next(error);
    }
  }

  static async removeSelf(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const doc = await Videographer.findOneAndDelete({ userId });
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Videographer profile not found"));

      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Videographer profile removed"));
    } catch (error) {
      next(error);
    }
  }

  /* ----------------------------- DASHBOARD ----------------------------- */
  static async dashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const videographer: any = await findVideographerByUser(userId);
      if (!videographer)
        return res
          .status(404)
          .json(new ApiError(404, "Videographer profile not found"));

      const assignments = await CampaignAssignment.find({
        videographer: videographer._id,
      }).lean();

      const summary = assignments.reduce(
        (acc: any, curr: any) => {
          const fee = Number(curr.agreedFee || 0);
          if (["accepted", "in_progress"].includes(curr.status))
            acc.pendingSubmissions += 1;
          if (["submitted"].includes(curr.status)) acc.awaitingReview += 1;
          if (["revision_required"].includes(curr.status)) acc.revisions += 1;
          if (["approved", "paid"].includes(curr.status)) {
            acc.completed += 1;
            acc.earnings += fee;
          }
          return acc;
        },
        {
          pendingSubmissions: 0,
          awaitingReview: 0,
          revisions: 0,
          completed: 0,
          earnings: 0,
        }
      );

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            profile: videographer,
            assignmentsSummary: summary,
          },
          "Videographer dashboard"
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /* ----------------------- CAMPAIGN PARTICIPATION ----------------------- */
  static async discoverCampaigns(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { budgetMin, budgetMax, location, category, duration, type } =
        req.query as any;

      const filter: any = { status: { $in: ["active", "pending"] } };
      const normalizedType = normalizeCampaignType(type);
      if (normalizedType) filter.campaignType = normalizedType;
      if (category) filter.interests = { $in: normalizeArray(category) };
      if (location)
        filter.audienceLocations = { $in: normalizeArray(location) };
      if (budgetMin || budgetMax) {
        filter.budget = {};
        if (budgetMin) filter.budget.$gte = Number(budgetMin);
        if (budgetMax) filter.budget.$lte = Number(budgetMax);
      }
      if (duration) filter.followerRange = String(duration);

      const result = await campaignService.getAll(
        { ...req.query, status: undefined },
        [
          { $match: filter },
          {
            $project: {
              name: 1,
              description: 1,
              startDate: 1,
              endDate: 1,
              audienceScope: 1,
              audienceLocations: 1,
              interests: 1,
              followerRange: 1,
              campaignType: 1,
              budget: 1,
              deliverables: 1,
              status: 1,
              videographerOwner: 1,
              brand: 1,
              createdByRole: 1,
              requirements: 1,
            },
          },
        ]
      );

      return res
        .status(200)
        .json(
          new ApiResponse(200, result, "Campaigns fetched for videographer")
        );
    } catch (error) {
      next(error);
    }
  }

  static async applyToCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const { id } = req.params;
      const campaign = await Campaign.findById(id);
      if (!campaign)
        return res.status(404).json(new ApiError(404, "Campaign not found"));

      const videographer: any = await findVideographerByUser(user._id);
      if (!videographer)
        return res
          .status(400)
          .json(new ApiError(400, "Videographer profile not found"));

      const existing = await CampaignAssignment.findOne({
        campaign: id,
        videographer: videographer._id,
      });
      if (existing)
        return res
          .status(400)
          .json(new ApiError(400, "Already applied or invited"));

      const assignment = await CampaignAssignment.create({
        campaign: id,
        videographer: videographer._id,
        assigneeType: "videographer",
        deliverables: req.body.deliverables ?? [],
        agreedFee: req.body.agreedFee,
        commissionRate: req.body.commissionRate,
        submission: { status: "pending" },
        status: "accepted",
      });
      return res
        .status(201)
        .json(new ApiResponse(201, assignment, "Applied successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async acceptInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const assignment = await CampaignAssignment.findById(req.params.id);
      if (!assignment)
        return res.status(404).json(new ApiError(404, "Assignment not found"));

      const videographer: any = await findVideographerByUser(user._id);
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (
        !isAdmin &&
        (!videographer ||
          assignment.assigneeType !== "videographer" ||
          String(assignment.videographer) !== String(videographer._id))
      ) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      assignment.status = "accepted";
      await assignment.save();
      return res
        .status(200)
        .json(new ApiResponse(200, assignment, "Invite accepted"));
    } catch (error) {
      next(error);
    }
  }

  static async declineInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const assignment = await CampaignAssignment.findById(req.params.id);
      if (!assignment)
        return res.status(404).json(new ApiError(404, "Assignment not found"));

      const videographer: any = await findVideographerByUser(user._id);
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (
        !isAdmin &&
        (!videographer ||
          assignment.assigneeType !== "videographer" ||
          String(assignment.videographer) !== String(videographer._id))
      ) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }
      assignment.status = "declined";
      await assignment.save();
      return res
        .status(200)
        .json(new ApiResponse(200, assignment, "Invite declined"));
    } catch (error) {
      next(error);
    }
  }

  static async submitDeliverables(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const assignment = await CampaignAssignment.findById(req.params.id);
      if (!assignment)
        return res.status(404).json(new ApiError(404, "Assignment not found"));

      const videographer: any = await findVideographerByUser(user._id);
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (
        !isAdmin &&
        (!videographer ||
          assignment.assigneeType !== "videographer" ||
          String(assignment.videographer) !== String(videographer._id))
      ) {
        return res.status(403).json(new ApiError(403, "Forbidden"));
      }

      assignment.deliverables =
        req.body.deliverables ?? assignment.deliverables;
      assignment.submission = {
        ...(assignment.submission || {}),
        files: req.body.files ?? assignment.submission?.files ?? [],
        links: req.body.links ?? assignment.submission?.links ?? [],
        type: req.body.type || assignment.submission?.type || "raw",
        notes: req.body.notes ?? assignment.submission?.notes,
        status: "pending",
        submittedAt: new Date(),
      };
      assignment.status = "submitted";
      await assignment.save();
      return res
        .status(200)
        .json(new ApiResponse(200, assignment, "Deliverables submitted"));
    } catch (error) {
      next(error);
    }
  }

  static async reviewSubmission(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));

      const assignment = await CampaignAssignment.findById(req.params.id);
      if (!assignment)
        return res.status(404).json(new ApiError(404, "Assignment not found"));

      const campaign = await Campaign.findById(assignment.campaign);
      if (!campaign)
        return res.status(404).json(new ApiError(404, "Campaign not found"));

      const isOwner = await ensureOwnership(
        req,
        assignment.campaign.toString(),
        campaign
      );
      if (!isOwner) return res.status(403).json(new ApiError(403, "Forbidden"));

      const status = String(req.body.status || "").toLowerCase();
      const allowed = ["approved", "revision_required"];
      if (!allowed.includes(status)) {
        return res.status(400).json(new ApiError(400, "Invalid review status"));
      }

      assignment.status = status as any;
      assignment.submission = {
        ...(assignment.submission || {}),
        status: status === "approved" ? "approved" : "revision_required",
        reviewedAt: new Date(),
        reviewerNote: req.body.reviewNotes || req.body.reviewerNote,
      };
      await assignment.save();

      return res
        .status(200)
        .json(new ApiResponse(200, assignment, "Submission reviewed"));
    } catch (error) {
      next(error);
    }
  }

  static async listAssignments(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const videographer: any = await findVideographerByUser(user._id);
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (!isAdmin && !videographer)
        return res
          .status(400)
          .json(new ApiError(400, "Videographer profile not found"));

      const statusParam = String(
        (req.params as any).status || ""
      ).toLowerCase();
      const filter: any = { assigneeType: "videographer" };
      if (statusParam) filter.status = statusParam;
      if (!isAdmin) filter.videographer = videographer?._id;

      const result = await assignmentService.getAll(
        { ...req.query, status: undefined },
        [{ $match: filter }]
      );
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Assignments fetched"));
    } catch (error) {
      next(error);
    }
  }

  /* ------------------- VIDEOGRAPHER-INITIATED CAMPAIGNS ------------------- */
  static async createCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const videographer: any = await findVideographerByUser(userId);
      if (!videographer)
        return res
          .status(400)
          .json(new ApiError(400, "Videographer profile not found"));

      const payload: any = {
        ...req.body,
        videographerOwner: videographer._id,
        createdByRole: "videographer",
        status: "pending",
      };

      if (!payload.name) {
        return res
          .status(400)
          .json(new ApiError(400, "Campaign name is required"));
      }

      // Ensure defaults for required fields
      payload.startDate = payload.startDate || new Date();
      payload.endDate =
        payload.endDate ||
        new Date(new Date().getTime() + 7 * 24 * 60 * 60 * 1000);
      payload.campaignType =
        normalizeCampaignType(payload.campaignType) || "hybrid";
      payload.deliverables = payload.deliverables || [];
      payload.budget = payload.budget || 0;

      const doc = await campaignService.create(payload);
      if (String(doc.status || "").toLowerCase() === "active") {
        await notifyCampaignActivated({ campaignId: String(doc._id) });
      }

      // Optional influencer invites at creation
      if (
        Array.isArray(req.body.invitedInfluencers) &&
        req.body.invitedInfluencers.length
      ) {
        const invites = req.body.invitedInfluencers.map(
          (influencerId: string) => ({
            campaign: doc._id,
            influencer: influencerId,
            assigneeType: "influencer",
            status: "invited",
            deliverables: payload.deliverables ?? [],
          })
        );
        await CampaignAssignment.insertMany(invites);
      }

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Campaign created for collaboration"));
    } catch (error) {
      next(error);
    }
  }

  static async listOwnedCampaigns(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const videographer: any = await findVideographerByUser(userId);
      const isAdmin =
        (req as any).user?.role &&
        Object.values(AdminRole).includes((req as any).user?.role);
      if (!isAdmin && !videographer)
        return res
          .status(400)
          .json(new ApiError(400, "Videographer profile not found"));

      const filter: any = { createdByRole: "videographer" };
      if (!isAdmin) filter.videographerOwner = videographer?._id;

      const result = await campaignService.getAll(
        { ...req.query, status: undefined },
        [{ $match: filter }]
      );

      return res
        .status(200)
        .json(new ApiResponse(200, result, "Owned campaigns fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async updateOwnedCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      const campaign = await Campaign.findById(id);
      if (!campaign)
        return res.status(404).json(new ApiError(404, "Campaign not found"));

      const allowed = await ensureOwnership(req, id, campaign);
      if (!allowed) return res.status(403).json(new ApiError(403, "Forbidden"));

      const payload = { ...req.body };
      const updated = await Campaign.findByIdAndUpdate(id, payload, {
        new: true,
        runValidators: true,
      });

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Campaign updated"));
    } catch (error) {
      next(error);
    }
  }

  static async deleteOwnedCampaign(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      const campaign = await Campaign.findById(id);
      if (!campaign)
        return res.status(404).json(new ApiError(404, "Campaign not found"));

      const allowed = await ensureOwnership(req, id, campaign);
      if (!allowed) return res.status(403).json(new ApiError(403, "Forbidden"));

      await Campaign.findByIdAndDelete(id);
      await CampaignAssignment.deleteMany({ campaign: id });
      return res.status(200).json(new ApiResponse(200, {}, "Campaign removed"));
    } catch (error) {
      next(error);
    }
  }

  /* ------------------------------ ADMIN ------------------------------ */
  static async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      // DON'T populate - just get the reference
      const videographer = await Videographer.findById(id);
      
      if (!videographer) {
        return res.status(404).json(new ApiError(404, "Videographer not found"));
      }

      // Get userId directly without populate
      const userId = videographer.userId;
      
      if (!userId) {
        return res.status(400).json(new ApiError(400, "Videographer does not have an associated user"));
      }

      // Update videographer status
      videographer.status = "approved";
      await videographer.save();

      // Update user with proper role and status
      await User.updateOne(
        { _id: userId },
        {
          $set: {
            role: UserRole.VIDEOGRAPHER,
            status: UserStatus.ACTIVE,
            verificationStatus: "verified",
          },
        }
      ).exec();

      // Re-fetch videographer with populated user data for response
      const updatedVideographer = await Videographer.findById(videographer._id).populate("userId");

      return res
        .status(200)
        .json(new ApiResponse(200, updatedVideographer, "Videographer approved"));
    } catch (error) {
      console.error("Approve error:", error);
      next(error);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const statusFilter = req.query.status as string | undefined;
      const filter: any = {};
      if (statusFilter) filter.status = statusFilter;

      const result = await paginateModel(
        Videographer,
        filter,
        req.query as any,
        undefined,
        { createdAt: -1 },
        { path: "userId" }
      );
      return res
        .status(200)
        .json(
          new ApiResponse(200, result, "Videographer applications fetched")
        );
    } catch (error) {
      next(error);
    }
  }

  /* -------------------- SELF PROFILE + DASHBOARD HELPERS -------------------- */
  static async getSelfProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const doc = await fetchProfileWithUser({
        userId: new mongoose.Types.ObjectId(userId),
      });
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Videographer profile not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Videographer profile fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async listAssignmentsDetailed(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const user = (req as any).user;
      if (!user?._id)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const videographer: any = await findVideographerByUser(user._id);
      const isAdmin =
        user?.role && Object.values(AdminRole).includes(user.role);
      if (!isAdmin && !videographer)
        return res
          .status(400)
          .json(new ApiError(400, "Videographer profile not found"));

      const statusFilter = (
        req.query.status as string | undefined
      )?.toLowerCase();
      const match: any = { assigneeType: "videographer" };
      if (!isAdmin) match.videographer = videographer?._id;
      if (statusFilter) match.status = statusFilter;

      const pipeline = [
        { $match: match },
        {
          $lookup: {
            from: "campaigns",
            localField: "campaign",
            foreignField: "_id",
            as: "campaign",
          },
        },
        { $unwind: { path: "$campaign", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "brands",
            localField: "campaign.brand",
            foreignField: "_id",
            as: "brand",
          },
        },
        { $unwind: { path: "$brand", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            campaign: 1,
            status: 1,
            deliverables: 1,
            agreedFee: 1,
            commissionRate: 1,
            submission: 1,
            createdAt: 1,
            updatedAt: 1,
            campaignName: "$campaign.name",
            campaignType: "$campaign.campaignType",
            campaignStatus: "$campaign.status",
            brandName: "$brand.companyName",
            startDate: "$campaign.startDate",
            endDate: "$campaign.endDate",
          },
        },
        { $sort: { createdAt: -1 } },
      ];

      const result = await assignmentService.getAll(
        { ...req.query, status: undefined },
        pipeline
      );
      return res
        .status(200)
        .json(
          new ApiResponse(200, result, "Assignments fetched with campaign data")
        );
    } catch (error) {
      next(error);
    }
  }

  static async earningsSummary(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId)
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      const videographer: any = await findVideographerByUser(userId);
      if (!videographer)
        return res
          .status(404)
          .json(new ApiError(404, "Videographer profile not found"));

      const aggregation = await CampaignAssignment.aggregate([
        { $match: { videographer: videographer._id } },
        {
          $group: {
            _id: "$status",
            total: { $sum: "$agreedFee" },
            count: { $sum: 1 },
          },
        },
      ]);

      const summary = aggregation.reduce(
        (acc: any, row: any) => {
          if (row._id === "approved" || row._id === "paid")
            acc.released += row.total || 0;
          if (row._id === "submitted" || row._id === "in_progress")
            acc.pending += row.total || 0;
          acc.counts[row._id] = { count: row.count, total: row.total };
          return acc;
        },
        { released: 0, pending: 0, counts: {} }
      );

      return res
        .status(200)
        .json(new ApiResponse(200, summary, "Earnings summary"));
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
          .json(
            new ApiError(400, "userId is required to create a videographer")
          );
      }

      const statusRaw = (req.body as any)?.status;
      const status = statusRaw ? String(statusRaw).toLowerCase() : "pending";
      const payload: any = { ...req.body, userId, status };
      payload.isApproved = status === "approved";

      const doc = await Videographer.create(payload);

      if (status === "approved") {
        await markUserActive(userId.toString(), UserRole.VIDEOGRAPHER);
      }

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Videographer created successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async listByStatus(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = (req.params as any).status;
    return VideographerController.list(req, res, next);
  }

  static async listByStatusParam(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const status = resolveStatusParam(req);
      const { id } = req.params;

      if (id) {
        const match = mongoose.Types.ObjectId.isValid(id)
          ? { status, $or: [{ _id: id }, { userId: id }] }
          : { status, userId: id };

        const doc = await Videographer.findOne(match).populate("userId").lean();
        if (!doc)
          return res
            .status(404)
            .json(new ApiError(404, "Videographer not found for given status"));

        return res
          .status(200)
          .json(new ApiResponse(200, doc, "Videographer fetched successfully"));
      }

      (req as any).query.status = status;
      return VideographerController.list(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  static async createByStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const statusParam = resolveStatusParam(req);
      const userId = (req.body as any)?.userId;
      if (!userId) {
        return res
          .status(400)
          .json(
            new ApiError(400, "userId is required to create a videographer")
          );
      }

      const payload: any = { ...req.body, userId, status: statusParam };
      if (statusParam === "approved") {
        payload.isApproved = true;
      }

      const doc = await Videographer.create(payload);

      if (statusParam === "approved") {
        await markUserActive(userId.toString(), UserRole.VIDEOGRAPHER);
      }

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Videographer created successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async updateByStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const statusParam = resolveStatusParam(req);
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

      const updated = await Videographer.findOneAndUpdate(match, payload, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        return res
          .status(404)
          .json(new ApiError(404, "Videographer not found"));
      }

      const userUpdates: any = {};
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
        if (
          (req.body as any)[field] !== undefined &&
          (req.body as any)[field] !== null
        ) {
          userUpdates[field] = (req.body as any)[field];
        }
      });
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
        await markUserActive(updated.userId.toString(), UserRole.VIDEOGRAPHER);
      }

      return res
        .status(200)
        .json(
          new ApiResponse(200, updated, "Videographer updated successfully")
        );
    } catch (error) {
      next(error);
    }
  }

  static async removeByStatus(req: Request, res: Response, next: NextFunction) {
    try {
      resolveStatusParam(req);
      const { id } = req.params;
      if (!id) return res.status(400).json(new ApiError(400, "id is required"));

      const deleted = await Videographer.findByIdAndDelete(id);
      if (!deleted)
        return res
          .status(404)
          .json(new ApiError(404, "Videographer not found"));

      return res
        .status(200)
        .json(
          new ApiResponse(200, deleted, "Videographer deleted successfully")
        );
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await videographerService.getById(req.params.id);
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Videographer not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Videographer fetched successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await videographerService.updateById(req.params.id, req.body);
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Videographer updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await videographerService.deleteById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Videographer deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  /* ----------------------------- PORTFOLIO ----------------------------- */
  static async addPortfolio(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const userId = (req as any).user?._id;
      if (!userId) {
        return res.status(401).json(new ApiError(401, "Unauthorized"));
      }

      // Check if user has videographer profile
      const videographer = await Videographer.findOne({ userId });
      if (!videographer) {
        return res.status(404).json(
          new ApiError(
            404,
            "Videographer profile not found. Please apply first."
          )
        );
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

      // Determine file type from mimetype, extension, or explicit type parameter
      let portfolioType: "video" | "post" = "video";
      if (req.body.portfolioType && ["video", "post"].includes(req.body.portfolioType)) {
        portfolioType = req.body.portfolioType;
      } else if (uploadedFile) {
        const mimetype = Array.isArray(uploadedFile)
          ? uploadedFile[0]?.mimetype
          : uploadedFile?.mimetype;
        if (mimetype) {
          portfolioType = mimetype.startsWith("video/") ? "video" : "post";
        } else {
          // Check file extension
          const url = typeof fileUrl === "string" ? fileUrl : "";
          const ext = url.split(".").pop()?.toLowerCase();
          const videoExts = ["mp4", "mov", "avi", "mkv", "webm", "flv", "wmv"];
          portfolioType = videoExts.includes(ext || "") ? "video" : "post";
        }
      }

      // Build portfolio item
      const portfolioItem: any = {
        url: fileUrl,
        portfolioType: portfolioType,
        title: req.body.title,
        thumbnail: req.body.thumbnail,
        sourceType: req.body.sourceType || "upload",
        category: req.body.category?.toLowerCase(),
        durationSeconds: req.body.durationSeconds ? parseInt(req.body.durationSeconds) : undefined,
        tags: req.body.tags ? (Array.isArray(req.body.tags) ? req.body.tags : [req.body.tags]) : [],
        isFeatured: req.body.isFeatured ? req.body.isFeatured === "true" || req.body.isFeatured === true : false,
      };

      // Add portfolio item to array
      if (!videographer.portfolio) {
        videographer.portfolio = [];
      }
      videographer.portfolio.push(portfolioItem);
      await videographer.save();

      return res.status(201).json(
        new ApiResponse(
          201,
          { portfolio: videographer.portfolio },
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

      const videographer = await Videographer.findOne({ userId });
      if (!videographer) {
        return res.status(404).json(
          new ApiError(404, "Videographer profile not found.")
        );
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

      const portfolio = Array.isArray(videographer.portfolio) ? videographer.portfolio : [];
      const itemIndex = portfolio.findIndex((entry: any) => {
        const entryId = entry?._id?.toString();
        return entryId === itemId || entry?.url === itemId || entry?.url === url;
      });

      if (itemIndex === -1) {
        return res.status(404).json(new ApiError(404, "Portfolio item not found"));
      }

      portfolio.splice(itemIndex, 1);
      videographer.portfolio = portfolio;
      await videographer.save();

      return res.status(200).json(
        new ApiResponse(200, { portfolio }, "Portfolio item removed successfully")
      );
    } catch (error: any) {
      next(error);
    }
  }
}
