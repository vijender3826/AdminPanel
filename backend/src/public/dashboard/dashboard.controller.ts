import { Request, Response } from "express";
import { User } from "../../modals/user.model";
import Influencer from "../../modals/influencer.model";
import Educator from "../../modals/educator.model";
import Brand from "../../modals/brand.model";
import Videographer from "../../modals/videographer.model";
import { Campaign } from "../../modals/campaign.model";
import { CampaignAssignment } from "../../modals/campaignAssignment.model";
import Shipping from "../../modals/shipping.model";


/* ---------------------------------------------------
   GET DASHBOARD DATA (Enterprise Level)
--------------------------------------------------- */
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    let { startDate, endDate } = req.query;

    const match: any = {};

    if (startDate && endDate) {
      match.createdAt = {
        $gte: new Date(startDate as string),
        $lte: new Date(endDate as string),
      };
    }

    /* ---------------------------------------------------
        USER STATUS BREAKDOWN
    --------------------------------------------------- */
    const userStatus = await User.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const userVerification = await User.aggregate([
      {
        $group: {
          _id: "$verificationStatus",
          count: { $sum: 1 },
        },
      },
    ]);

    /* ---------------------------------------------------
        INFLUENCER STATUS BREAKDOWN
    --------------------------------------------------- */
    const influencerStatus = await Influencer.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    /* ---------------------------------------------------
        EDUCATOR STATUS BREAKDOWN
    --------------------------------------------------- */
    const educatorStatus = await Educator.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    /* ---------------------------------------------------
        BRAND STATUS BREAKDOWN
    --------------------------------------------------- */
    const brandStatus = await Brand.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    /* ---------------------------------------------------
        DAILY SIGNUP GRAPH — USERS
    --------------------------------------------------- */
    const userGraph = await User.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    /* ---------------------------------------------------
        DAILY CREATION GRAPH — INFLUENCERS
    --------------------------------------------------- */
    const influencerGraph = await Influencer.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    /* ---------------------------------------------------
        DAILY CREATION GRAPH — EDUCATORS
    --------------------------------------------------- */
    const educatorGraph = await Educator.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    /* ---------------------------------------------------
        DAILY CREATION GRAPH — BRANDS
    --------------------------------------------------- */
    const brandGraph = await Brand.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    /* ---------------------------------------------------
        VIDEOGRAPHER STATUS BREAKDOWN & GRAPH
    --------------------------------------------------- */
    const videographerStatus = await Videographer.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const videographerGraph = await Videographer.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    /* ---------------------------------------------------
        BARTER + SHIPMENT HEALTH
    --------------------------------------------------- */
    const barterCampaignStatus = await Campaign.aggregate([
      { $match: { campaignType: "barter" } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const barterAssignmentStatus = await CampaignAssignment.aggregate([
      {
        $lookup: {
          from: "campaigns",
          localField: "campaign",
          foreignField: "_id",
          as: "campaign",
        },
      },
      { $unwind: { path: "$campaign", preserveNullAndEmptyArrays: false } },
      { $match: { "campaign.campaignType": "barter" } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const shipmentStatus = await Shipping.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const recentShipments = await Shipping.aggregate([
      { $sort: { createdAt: -1 } },
      { $limit: 6 },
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
        $project: {
          _id: 1,
          status: 1,
          provider: 1,
          trackingId: 1,
          awb: 1,
          createdAt: 1,
          campaignName: "$campaign.name",
        },
      },
    ]);

    /* ---------------------------------------------------
        TOTAL COUNTS (For Quick Cards)
    --------------------------------------------------- */
    const [
      totalUsers,
      totalInfluencers,
      totalEducators,
      totalBrands,
      totalVideographers,
    ] = await Promise.all([
      User.countDocuments(),
      Influencer.countDocuments(),
      Educator.countDocuments(),
      Brand.countDocuments(),
      Videographer.countDocuments(),
    ]);

    /* ---------------------------------------------------
        FINAL RESPONSE
    --------------------------------------------------- */
    res.json({
      success: true,

      summary: {
        totalUsers,
        totalInfluencers,
        totalEducators,
        totalBrands,
        totalVideographers,
      },

      userStatusBreakdown: {
        statuses: userStatus, // active, inactive, suspended, pending_verification
        verification: userVerification, // verified, pending, not-verified
      },

      influencerStatusBreakdown: influencerStatus, // approved, rejected, suspended, pending

      educatorStatusBreakdown: educatorStatus, // approved, rejected, suspended, pending

      brandStatusBreakdown: brandStatus, // approved, rejected, suspended, pending
      
      videographerStatusBreakdown: videographerStatus, // pending, approved, rejected, suspended
      
      graphs: {
        users: userGraph,
        influencers: influencerGraph,
        educators: educatorGraph,
        brands: brandGraph,
        videographers: videographerGraph,
      },

      barter: {
        campaignStatus: barterCampaignStatus,
        assignmentStatus: barterAssignmentStatus,
      },

      shipments: {
        statusBreakdown: shipmentStatus,
        recent: recentShipments,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ success: false, error: "Server error" });
  }
};
