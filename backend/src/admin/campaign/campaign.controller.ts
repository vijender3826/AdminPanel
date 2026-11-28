import { Request, Response, NextFunction } from "express";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import { Campaign } from "../../modals/campaign.model";
import { CampaignAssignment } from "../../modals/campaignAssignment.model";
import { CampaignMetric } from "../../modals/campaignMetric.model";
import { CommonService } from "../../services/common.services";
import Shipping from "../../modals/shipping.model";
import mongoose from "mongoose";
import { PlatformPricingSettingsService } from "../../services/platformPricingSettings.service";
import { notifyCampaignActivated } from "../../services/notification.triggers";

const campaignService = new CommonService(Campaign);
const assignmentService = new CommonService(CampaignAssignment);
const metricService = new CommonService(CampaignMetric);
const shippingService = new CommonService(Shipping);

const safeStringExpression = (path: string) => ({
  $cond: [
    { $isArray: path },
    { $ifNull: [{ $arrayElemAt: [path, 0] }, ""] },
    { $ifNull: [path, ""] },
  ],
});

const aggregateOverview = async (start: Date, end: Date) => {
  const dateFilter = { createdAt: { $gte: start, $lte: end } };
  const campaigns = await Campaign.find(dateFilter)
    .sort({ createdAt: -1 })
    .lean();

  const statusCounts = await Campaign.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
  ]);

  const typeCounts = await Campaign.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: "$campaignType",
        count: { $sum: 1 },
        budget: { $sum: { $ifNull: ["$budget", 0] } },
      },
    },
    { $sort: { count: -1 } },
  ]);

  const paymentBreakdown = campaigns.reduce(
    (acc, campaign: any) => {
      const budget = Number(campaign.budget || 0);
      const commission = PlatformPricingSettingsService.calculateCampaignCommission(
        budget,
      );
      const totalPrice = Number((budget + commission.platformFee).toFixed(2));

      acc.totalBudget += budget;
      acc.totalPlatformFees += commission.platformFee;
      acc.totalCampaignPrice += totalPrice;
      acc.paidCommissionCount +=
        campaign.commissionPaymentStatus === "paid" ? 1 : 0;
      acc.pendingCommissionCount +=
        campaign.commissionPaymentStatus === "paid" ? 0 : 1;
      acc.paidBudgetCount += campaign.budgetPaymentStatus === "paid" ? 1 : 0;
      acc.pendingBudgetCount += campaign.budgetPaymentStatus === "paid" ? 0 : 1;
      return acc;
    },
    {
      totalBudget: 0,
      totalPlatformFees: 0,
      totalCampaignPrice: 0,
      paidCommissionCount: 0,
      pendingCommissionCount: 0,
      paidBudgetCount: 0,
      pendingBudgetCount: 0,
    },
  );

  const recentCampaigns = campaigns.slice(0, 8).map((campaign: any) => {
    const budget = Number(campaign.budget || 0);
    const commission = PlatformPricingSettingsService.calculateCampaignCommission(
      budget,
    );
    const totalPrice = Number((budget + commission.platformFee).toFixed(2));
    const acceptors = Array.isArray(campaign.acceptors) ? campaign.acceptors : [];
    const approvedAcceptors = acceptors.filter(
      (acceptor: any) => acceptor.acceptanceStatus === "accepted",
    ).length;

    return {
      _id: campaign._id,
      name: campaign.name,
      status: campaign.status,
      campaignType: campaign.campaignType,
      targetUser: campaign.targetUser,
      budget,
      platformFee: Number(commission.platformFee.toFixed(2)),
      totalCampaignPrice: totalPrice,
      commissionPaymentStatus: campaign.commissionPaymentStatus || "pending",
      budgetPaymentStatus: campaign.budgetPaymentStatus || "pending",
      maxAcceptors: campaign.maxAcceptors || 0,
      totalAcceptorsCount: campaign.totalAcceptorsCount || acceptors.length || 0,
      approvedAcceptorsCount:
        campaign.approvedAcceptorsCount ?? approvedAcceptors ?? 0,
      createdAt: campaign.createdAt,
      startDate: campaign.startDate,
      endDate: campaign.endDate,
    };
  });

  const summary = {
    totalCampaigns: campaigns.length,
    activeCampaigns: campaigns.filter((c: any) => c.status === "active").length,
    pendingCampaigns: campaigns.filter((c: any) => c.status === "pending").length,
    completedCampaigns: campaigns.filter((c: any) => c.status === "completed").length,
    cancelledCampaigns: campaigns.filter((c: any) => c.status === "cancelled").length,
    totalBudget: Number(paymentBreakdown.totalBudget.toFixed(2)),
    totalPlatformFees: Number(paymentBreakdown.totalPlatformFees.toFixed(2)),
    totalCampaignPrice: Number(paymentBreakdown.totalCampaignPrice.toFixed(2)),
    paidCommissionCount: paymentBreakdown.paidCommissionCount,
    pendingCommissionCount: paymentBreakdown.pendingCommissionCount,
    paidBudgetCount: paymentBreakdown.paidBudgetCount,
    pendingBudgetCount: paymentBreakdown.pendingBudgetCount,
  };

  const paymentStatusCounts = [
    {
      _id: "commission_paid",
      count: paymentBreakdown.paidCommissionCount,
    },
    {
      _id: "commission_pending",
      count: paymentBreakdown.pendingCommissionCount,
    },
    {
      _id: "budget_paid",
      count: paymentBreakdown.paidBudgetCount,
    },
    {
      _id: "budget_pending",
      count: paymentBreakdown.pendingBudgetCount,
    },
  ].filter((row) => row.count > 0);

  const performance = await CampaignMetric.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: "$campaign",
        likes: { $sum: "$metrics.likes" },
        comments: { $sum: "$metrics.comments" },
        shares: { $sum: "$metrics.shares" },
        views: { $sum: "$metrics.views" },
        conversions: { $sum: "$metrics.conversions" },
        revenue: { $sum: "$metrics.revenue" },
      },
    },
    {
      $lookup: {
        from: "campaigns",
        localField: "_id",
        foreignField: "_id",
        as: "campaign",
      },
    },
    { $unwind: { path: "$campaign", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        likes: 1,
        comments: 1,
        shares: 1,
        views: 1,
        conversions: 1,
        revenue: 1,
        name: "$campaign.name",
      },
    },
    { $sort: { views: -1 } },
    { $limit: 5 },
  ]);

  const campaignTimelineMap = new Map<
    string,
    { _id: string; totalBudget: number; platformFees: number }
  >();

  for (const campaign of campaigns as any[]) {
    const day = new Date(campaign.createdAt).toISOString().split("T")[0];
    const budget = Number(campaign.budget || 0);
    const commission = PlatformPricingSettingsService.calculateCampaignCommission(
      budget,
    );
    const current = campaignTimelineMap.get(day) || {
      _id: day,
      totalBudget: 0,
      platformFees: 0,
    };

    current.totalBudget += budget;
    current.platformFees += commission.platformFee;
    campaignTimelineMap.set(day, current);
  }

  const campaignTimeline = Array.from(campaignTimelineMap.values()).sort((a, b) =>
    a._id.localeCompare(b._id),
  );

  return {
    summary,
    statusCounts,
    typeCounts,
    paymentStatusCounts,
    campaigns: recentCampaigns,
    recentCampaigns,
    performance,
    campaignTimeline,
  };
};

const parseOverviewDateRange = (query: Request["query"]) => {
  const { startDate, endDate } = query;
  const now = new Date();

  const start = startDate
    ? new Date(startDate as string)
    : (() => {
        const d = new Date(now);
        d.setDate(now.getDate() - 30);
        return d;
      })();
  const end = endDate ? new Date(endDate as string) : now;

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ApiError(400, "Invalid startDate or endDate");
  }

  if (start > end) {
    throw new ApiError(400, "startDate must be earlier than or equal to endDate");
  }

  return { start, end };
};

export class CampaignController {
  static async createCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      // Prepare payload from request body
      let payload: any = req.body;

      // ========== EXTRACT S3 URLs FROM FILE UPLOADS ==========
      // Flutter sends bracket notation: 'product[images][0]', 'product[images][1]', etc.
      // S3 middleware stores as arrays: [{ url: '...', size: ..., ... }]

      // Ensure product exists
      if (!payload.product) {
        payload.product = {};
      }

      // Collect all product image URLs from bracket notation fields
      const productImageURLs: string[] = [];
      const keysToDelete: string[] = [];

      for (const key in payload) {
        // Match pattern: product[images][0], product[images][1], etc.
        if (key.match(/^product\[images\]\[\d+\]$/)) {
          const value = payload[key];
          // value is an array of file objects or URL strings
          if (Array.isArray(value) && value.length > 0) {
            const url = typeof value[0] === "string" ? value[0] : value[0]?.url;
            if (url) {
              productImageURLs.push(url);
            }
          }
          keysToDelete.push(key);
        }
      }

      // Remove bracket notation keys and set product.images
      keysToDelete.forEach((key) => delete payload[key]);
      if (productImageURLs.length > 0) {
        payload.product.images = productImageURLs;
      }

      // Handle flat productImages field (from other file methods)
      if (payload.productImages && Array.isArray(payload.productImages)) {
        const imageURLs = payload.productImages.map((img: any) =>
          typeof img === "string" ? img : img.url
        );
        if (imageURLs.length > 0) {
          payload.product.images = imageURLs;
        }
        delete payload.productImages;
      }

      // Handle cover image
      if (payload.coverImage && Array.isArray(payload.coverImage)) {
        const coverImageUrl =
          typeof payload.coverImage[0] === "string"
            ? payload.coverImage[0]
            : payload.coverImage[0]?.url;
        if (coverImageUrl) {
          payload.coverImage = coverImageUrl;
        }
      }

      // ========== PARSE DELIVERABLES COUNTS ==========
      // Convert deliverable counts from string to number
      if (payload.deliverables && typeof payload.deliverables === "object") {
        payload.deliverables = {
          reelsCount: payload.deliverables.reelsCount ? Number(payload.deliverables.reelsCount) : 0,
          storiesCount: payload.deliverables.storiesCount ? Number(payload.deliverables.storiesCount) : 0,
          postsCount: payload.deliverables.postsCount ? Number(payload.deliverables.postsCount) : 0,
          videosCount: payload.deliverables.videosCount ? Number(payload.deliverables.videosCount) : 0,
        };
      }

      // Calculate budget
      if (payload.perAcceptorAmount && payload.maxAcceptors) {
        payload.budget = Number(payload.perAcceptorAmount) * Number(payload.maxAcceptors);
      }

      const campaign = await campaignService.create(payload);
      if (String(campaign.status || "").toLowerCase() === "active") {
        await notifyCampaignActivated({ campaignId: String(campaign._id) });
      }
      return res
        .status(201)
        .json(new ApiResponse(201, campaign, "Campaign created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async listCampaigns(req: Request, res: Response, next: NextFunction) {
    try {
      const statusParam = (req.query.status as string) || (req.params as any).status;
      const matchStage: any = {};
      if (statusParam) matchStage.status = String(statusParam).toLowerCase();

      const pipeline = [
        ...(Object.keys(matchStage).length ? [{ $match: matchStage }] : []),
        {
          $lookup: {
            from: "brands",
            localField: "brand",
            foreignField: "_id",
            as: "brandData",
          },
        },
        { $unwind: { path: "$brandData", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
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
            brand: 1,
            brandName: "$brandData.companyName",
            status: 1,
            paymentDetails: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        },
      ];
      
      const result = await campaignService.getAll(req.query, pipeline);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async listShipments(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const pipeline = [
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
            from: "influencers",
            localField: "influencer",
            foreignField: "_id",
            as: "influencer",
          },
        },
        {
          $unwind: { path: "$influencer", preserveNullAndEmptyArrays: true },
        },
        {
          $lookup: {
            from: "users",
            localField: "influencer.userId",
            foreignField: "_id",
            as: "influencerUser",
          },
        },
        {
          $unwind: {
            path: "$influencerUser",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "videographers",
            localField: "videographer",
            foreignField: "_id",
            as: "videographer",
          },
        },
        {
          $unwind: { path: "$videographer", preserveNullAndEmptyArrays: true },
        },
        {
          $lookup: {
            from: "users",
            localField: "videographer.userId",
            foreignField: "_id",
            as: "videographerUser",
          },
        },
        {
          $unwind: {
            path: "$videographerUser",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 1,
            provider: 1,
            status: 1,
            awb: 1,
            trackingId: 1,
            assignment: 1,
            createdAt: 1,
            campaignId: "$campaign._id",
            campaignName: "$campaign.name",
            campaignType: "$campaign.campaignType",
            assigneeType: {
              $cond: [
                { $ifNull: ["$videographer", false] },
                "videographer",
                "influencer",
              ],
            },
            assigneeName: {
              $ifNull: [
                {
                  $trim: {
                    input: {
                      $concat: [
                        safeStringExpression("$videographerUser.firstName"),
                        " ",
                        safeStringExpression("$videographerUser.lastName"),
                      ],
                    },
                  },
                },
                {
                  $trim: {
                    input: {
                      $concat: [
                        safeStringExpression("$influencerUser.firstName"),
                        " ",
                        safeStringExpression("$influencerUser.lastName"),
                      ],
                    },
                  },
                },
              ],
            },
            assigneeEmail: {
              $ifNull: ["$videographerUser.email", "$influencerUser.email"],
            },
            assigneePhone: {
              $ifNull: ["$videographerUser.mobile", "$influencerUser.mobile"],
            },
          },
        },
      ];

      const result = await shippingService.getAll(req.query, pipeline);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Shipments fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await campaignService.getById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await campaignService.updateById(req.params.id, req.body);
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Campaign updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateCampaignStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      const status = (req.body.status as string | undefined)?.toLowerCase();
      const allowed = ["active", "pending", "completed", "cancelled", "draft"];
      if (!status || !allowed.includes(status)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid or missing status"));
      }
      const updated = await campaignService.updateById(id, { status });
      if (!updated)
        return res.status(404).json(new ApiError(404, "Campaign not found"));
      if (status === "active") {
        await notifyCampaignActivated({ campaignId: String(updated._id) });
      }
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Campaign status updated"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      await campaignService.deleteById(req.params.id);
      return res
        .status(200)
        .json(new ApiResponse(200, {}, "Campaign deleted successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async createAssignment(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = req.body;
      const assignment = await assignmentService.create(payload);
      return res
        .status(201)
        .json(new ApiResponse(201, assignment, "Assignment created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async listAssignments(req: Request, res: Response, next: NextFunction) {
    try {
      const statusParam = (req.query.status as string | undefined)?.toLowerCase();
      const matchStage: any = {};
      if (statusParam) matchStage.status = statusParam;

      const pipeline = [
        ...(Object.keys(matchStage).length ? [{ $match: matchStage }] : []),
        {
          $lookup: {
            from: "campaigns",
            localField: "campaign",
            foreignField: "_id",
            as: "campaignData",
          },
        },
        { $unwind: { path: "$campaignData", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "influencers",
            let: { acceptorId: "$acceptorId", role: "$acceptorRole" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$_id", "$$acceptorId"] },
                      { $eq: ["$$role", "influencer"] },
                    ],
                  },
                },
              },
              {
                $lookup: {
                  from: "users",
                  localField: "userId",
                  foreignField: "_id",
                  as: "userData",
                },
              },
              {
                $unwind: {
                  path: "$userData",
                  preserveNullAndEmptyArrays: true,
                },
              },
            ],
            as: "influencerData",
          },
        },
        {
          $unwind: {
            path: "$influencerData",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "videographers",
            let: { acceptorId: "$acceptorId", role: "$acceptorRole" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$_id", "$$acceptorId"] },
                      { $eq: ["$$role", "videographer"] },
                    ],
                  },
                },
              },
              {
                $lookup: {
                  from: "users",
                  localField: "userId",
                  foreignField: "_id",
                  as: "userData",
                },
              },
              {
                $unwind: {
                  path: "$userData",
                  preserveNullAndEmptyArrays: true,
                },
              },
            ],
            as: "videographerData",
          },
        },
        {
          $unwind: {
            path: "$videographerData",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 1,
            campaign: 1,
            acceptorId: 1,
            influencer: 1,
            videographer: 1,
            deliverables: 1,
            agreedFee: 1,
            commissionRate: 1,
            escrowReleased: 1,
            status: 1,
            createdAt: 1,
            updatedAt: 1,
            campaignName: {
              $ifNull: ["$campaignData.name", { $ifNull: ["$campaignData.title", ""] }],
            },
            acceptorProfileId: "$acceptorId",
            acceptorRole: {
              $ifNull: ["$acceptorRole", { $ifNull: ["$assigneeType", ""] }],
            },
            acceptorUserId: {
              $switch: {
                branches: [
                  {
                    case: { $eq: ["$acceptorRole", "influencer"] },
                    then: "$influencerData.userData._id",
                  },
                  {
                    case: { $eq: ["$acceptorRole", "videographer"] },
                    then: "$videographerData.userData._id",
                  },
                ],
                default: null,
              },
            },
            acceptorName: {
              $switch: {
                branches: [
                  {
                    case: { $eq: ["$acceptorRole", "influencer"] },
                    then: {
                      $let: {
                        vars: {
                          fullName: {
                            $trim: {
                              input: {
                                $concat: [
                                  safeStringExpression("$influencerData.userData.firstName"),
                                  " ",
                                  safeStringExpression("$influencerData.userData.lastName"),
                                ],
                              },
                            },
                          },
                        },
                        in: {
                          $cond: [
                            { $gt: [{ $strLenCP: "$$fullName" }, 0] },
                            "$$fullName",
                            {
                              $ifNull: [
                                "$influencerData.userData.username",
                                { $ifNull: ["$influencerData.userId", ""] },
                              ],
                            },
                          ],
                        },
                      },
                    },
                  },
                  {
                    case: { $eq: ["$acceptorRole", "videographer"] },
                    then: {
                      $let: {
                        vars: {
                          fullName: {
                            $trim: {
                              input: {
                                $concat: [
                                  safeStringExpression("$videographerData.userData.firstName"),
                                  " ",
                                  safeStringExpression("$videographerData.userData.lastName"),
                                ],
                              },
                            },
                          },
                        },
                        in: {
                          $cond: [
                            { $gt: [{ $strLenCP: "$$fullName" }, 0] },
                            "$$fullName",
                            {
                              $ifNull: [
                                "$videographerData.userData.username",
                                { $ifNull: ["$videographerData.userId", ""] },
                              ],
                            },
                          ],
                        },
                      },
                    },
                  },
                ],
                default: {
                  $ifNull: ["$acceptorId", ""],
                },
              },
            },
            paymentStatus: {
              $cond: [
                { $eq: ["$status", "paid"] },
                "paid",
                {
                  $cond: [
                    { $eq: ["$escrowReleased", true] },
                    "released",
                    "pending",
                  ],
                },
              ],
            },
          },
        },
      ];
      const result = await assignmentService.getAll(req.query, pipeline);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAssignment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      const doc = await assignmentService.getById(id);
      if (!doc) return res.status(404).json(new ApiError(404, "Assignment not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, doc, "Assignment fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateAssignment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      const updated = await assignmentService.updateById(id, req.body);
      if (!updated) return res.status(404).json(new ApiError(404, "Assignment not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Assignment updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteAssignment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      await assignmentService.deleteById(id);
      return res
        .status(200)
        .json(new ApiResponse(200, {}, "Assignment deleted successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async addMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const metric = await metricService.create(req.body);
      return res
        .status(201)
        .json(new ApiResponse(201, metric, "Metrics recorded successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async overview(req: Request, res: Response, next: NextFunction) {
    try {
      const { start, end } = parseOverviewDateRange(req.query);

      const overviewData = await aggregateOverview(start, end);

      return res.status(200).json(new ApiResponse(200, overviewData));
    } catch (err) {
      next(err);
    }
  }

  static async exportOverview(req: Request, res: Response, next: NextFunction) {
    try {
      const { start, end } = parseOverviewDateRange(req.query);

      const {
        summary,
        statusCounts,
        typeCounts,
        paymentStatusCounts,
        recentCampaigns,
      } = await aggregateOverview(start, end);

      const toCsv = (rows: Record<string, any>[], headers: string[]) => {
        const escaped = (val: any) => {
          if (val === null || val === undefined) return "";
          const str = String(val);
          return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
        };
        const headerRow = headers.join(",");
        const body = rows
          .map((row) => headers.map((h) => escaped((row as any)[h])).join(","))
          .join("\n");
        return `${headerRow}\n${body}`;
      };

      const statusCsv = toCsv(statusCounts, ["_id", "count"]);
      const typeCsv = toCsv(typeCounts, ["_id", "count", "budget"]);
      const paymentCsv = toCsv(paymentStatusCounts, ["_id", "count"]);
      const campaignsCsv = toCsv(recentCampaigns, [
        "name",
        "status",
        "campaignType",
        "targetUser",
        "budget",
        "platformFee",
        "totalCampaignPrice",
        "commissionPaymentStatus",
        "budgetPaymentStatus",
        "totalAcceptorsCount",
        "approvedAcceptorsCount",
      ]);

      const combined = [
        "Section,Value",
        `"Summary","Total Campaigns=${summary.totalCampaigns}; Total Budget=${summary.totalBudget}; Total Platform Fees=${summary.totalPlatformFees}; Total Campaign Price=${summary.totalCampaignPrice}"`,
        "\"Status Breakdown\"",
        statusCsv,
        "",
        "\"Type Breakdown\"",
        typeCsv,
        "",
        "\"Payment Breakdown\"",
        paymentCsv,
        "",
        "\"Recent Campaigns\"",
        campaignsCsv,
      ].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=\"campaign_overview.csv\"");
      return res.status(200).send(combined);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get current admin commission settings
   */
  static async getCommissionSettings(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const snapshot = PlatformPricingSettingsService.getSnapshot();
      const settings = {
        commissionType: snapshot.campaign.feeMode,
        commissionValue: snapshot.campaign.feeValue,
        feeRules: snapshot.campaign.feeRules,
        currency: snapshot.currency,
      };

      return res
        .status(200)
        .json(
          new ApiResponse(200, settings, "Commission settings retrieved successfully")
        );
    } catch (err) {
      next(err);
    }
  }

  /**
   * Update admin commission settings
   * Body: { commissionType: "percentage" | "fixed", commissionValue: number }
   */
  static async updateCommissionSettings(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { commissionType, commissionValue, feeRules } = req.body;
      const normalizedFeeRules = Array.isArray(feeRules)
        ? feeRules
        : typeof feeRules === "string"
          ? feeRules
              .split(/[\n,]/)
              .map((item) => item.trim())
              .filter((item) => item.length > 0)
          : [];
      const commissionValueNumber =
        typeof commissionValue === "number" ? commissionValue : Number(commissionValue);

      // Validation
      if (!commissionType || commissionValue === undefined) {
        return res
          .status(400)
          .json(
            new ApiError(400, "commissionType and commissionValue are required")
          );
      }

      if (!["percentage", "fixed"].includes(commissionType)) {
        return res
          .status(400)
          .json(new ApiError(400, "commissionType must be 'percentage' or 'fixed'"));
      }

      if (!Number.isFinite(commissionValueNumber) || commissionValueNumber < 0) {
        return res
          .status(400)
          .json(new ApiError(400, "commissionValue must be a non-negative number"));
      }

      // Validate ranges
      if (commissionType === "percentage" && commissionValueNumber > 100) {
        return res
          .status(400)
          .json(new ApiError(400, "Percentage commission cannot exceed 100%"));
      }

      const updatedSettings = await PlatformPricingSettingsService.upsertSettings({
        campaign: {
          feeMode: commissionType,
          feeValue: commissionValueNumber,
          feeRules: normalizedFeeRules,
        },
      });

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            {
              commissionType: updatedSettings.campaign.feeMode,
              commissionValue: updatedSettings.campaign.feeValue,
              feeRules: updatedSettings.campaign.feeRules,
              currency: updatedSettings.currency,
            },
            "Commission settings updated successfully"
          )
        );
    } catch (err) {
      next(err);
    }
  }
}
