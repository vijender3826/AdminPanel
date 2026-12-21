import mongoose, { type PipelineStage } from "mongoose";
import { Request, Response, NextFunction } from "express";
import Brand from "../../modals/brand.model";
import Influencer from "../../modals/influencer.model";
import Videographer from "../../modals/videographer.model";
import Industry from "../../modals/industry.model";
import { User } from "../../modals/user.model";
import { config } from "../../config/config";
import { exampleFilter, Listing, PROMO_LIMIT, promotionFilter, Role, roles, toCard } from "./promotion";

const models = { brand: Brand, influencer: Influencer, videographer: Videographer };

// MongoDB projects display fields only. Do not expose contact details, owner IDs,
// tokens, gated portfolios or a brand contact's personal photo.
async function selectProfiles(role: Role, demoIds: unknown[], limit: number, exampleIds?: unknown[]) {
  const { mobiles, mobilePrefixes } = config.testLogin;
  const ig = "$platforms.instagram";
  const brand = role === "brand";
  const person = { $concat: [{ $ifNull: ["$owner.firstName", ""] }, " ", { $ifNull: ["$owner.lastName", ""] }] };
  const pipeline: PipelineStage[] = [
    { $match: { status: "approved", ...(exampleIds && { _id: { $in: exampleIds } }) } },
    { $lookup: { from: User.collection.name, localField: "userId", foreignField: "_id", as: "owner" } },
    { $unwind: "$owner" },
    { $match: exampleIds ? exampleFilter(role, demoIds, exampleIds) : promotionFilter(role, demoIds, mobiles, mobilePrefixes) },
  ];
  if (brand) {
    pipeline.push({ $lookup: { from: Industry.collection.name, localField: "industry", foreignField: "_id", as: "sector" } });
  }
  pipeline.push(
    { $project: {
      _id: 1,
      name: { $trim: { input: brand ? { $ifNull: ["$companyName", ""] } : person } },
      avatar: brand ? "$logo" : "$owner.avatar",
      city: brand ? { $ifNull: ["$city", "$address.city"] } : { $ifNull: ["$city", "$owner.city"] },
      tags: brand ? "$sector.name" : role === "influencer" ? "$niches" : "$categories",
      ...(role === "influencer" && !exampleIds && { followers: `${ig}.followers`, verified: `${ig}.isInstagramVerified` }),
    } },
    { $match: { name: { $ne: "" } } },
    { $addFields: { hasImage: { $gt: ["$avatar", ""] } } },
    { $sort: { hasImage: -1, _id: -1 } },
    { $limit: limit },
  );
  const rows: Listing[] = await models[role].aggregate(pipeline).exec();
  return rows.map(row => exampleIds
    ? { ...toCard(role, { ...row, verified: false }), sample: true }
    : toCard(role, row));
}

/** Examples are opt-in and never mixed into the public member arrays. */
export const getWebShowcase = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Math.max(1, Math.min(PROMO_LIMIT, Number.parseInt(String(req.query.limit), 10) || PROMO_LIMIT));
    const registry = mongoose.connection.db!.collection("demo_seed_records");
    const demoIds = await registry.distinct("ids", { model: "User" });
    const data = await Promise.all(roles.map(role => selectProfiles(role, demoIds, limit)));
    const [influencers, brands, videographers] = data;
    let examples;
    if (req.query.examples === "1") {
      const modelsByRole = { influencer: "Influencer", brand: "Brand", videographer: "Videographer" };
      const groups = await Promise.all(roles.map(async role => {
        const ids = await registry.distinct("ids", { model: modelsByRole[role] });
        return ids.length && demoIds.length ? selectProfiles(role, demoIds, limit, ids) : [];
      }));
      examples = { influencers: groups[0], brands: groups[1], videographers: groups[2] };
    }
    res.set("Cache-Control", "public, max-age=60");
    return res.status(200).json({ success: true, data: { influencers, brands, videographers }, examples });
  } catch (error) {
    next(error);
  }
};
