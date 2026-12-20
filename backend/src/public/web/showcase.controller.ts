import mongoose from "mongoose";
import { Request, Response, NextFunction } from "express";
import Brand from "../../modals/brand.model";
import Influencer from "../../modals/influencer.model";
import Videographer from "../../modals/videographer.model";
import Industry from "../../modals/industry.model";
import { User, UserRole, UserStatus } from "../../modals/user.model";
import { config } from "../../config/config";

/**
 * GET /api/web/showcase?limit=12
 * Public cards for the marketing website: real, active accounts with an approved role profile.
 *
 * Only display fields leave the server (name, photo, city, a few tags, follower count): no contact details,
 * Instagram tokens or media. Accounts created by `npm run seed:demo` (listed in demo_seed_records), any
 * @example.com account and the test-login numbers are never shown, so the website lists real people only.
 */

type Role = "influencer" | "brand" | "videographer";
export interface ShowcaseCard {
  id: string;
  role: Role;
  name: string;
  avatar?: string;
  cover?: string;
  city?: string;
  tags: string[];
  followers?: number;
  verified?: boolean;
}

const CACHE_MS = 5 * 60 * 1000;
const MAX_LIMIT = 24;
let cache: { at: number; limit: number; data: Record<string, ShowcaseCard[]> } | null = null;

const isHttpUrl = (v: unknown): v is string => typeof v === "string" && /^https?:\/\//i.test(v.trim());
// Hide free-text junk ("ru4", "") but keep real labels such as "Food & Travel" or "Social Media Reels".
const cleanTags = (values: unknown[], max = 2) =>
  [...new Set(values.filter((v): v is string => typeof v === "string").map((v) => v.trim()))]
    .filter((v) => /^[\p{L}][\p{L} &/'-]{2,28}$/u.test(v))
    .slice(0, max);
const fullName = (u: any) => [u?.firstName, u?.lastName].map((s) => String(s || "").trim()).filter(Boolean).join(" ");
const isTestMobile = (mobile: string) =>
  config.testLogin.mobiles.includes(mobile) || config.testLogin.mobilePrefixes.some((p) => mobile.startsWith(p));

const loadShowcase = async (limit: number): Promise<Record<string, ShowcaseCard[]>> => {
  const demo = await mongoose.connection
    .db!.collection("demo_seed_records")
    .findOne({ model: "User" }, { projection: { ids: 1 } });
  const demoIds = ((demo?.ids as mongoose.Types.ObjectId[]) || []).map((id) => new mongoose.Types.ObjectId(String(id)));

  const users = (
    await User.find({
      _id: { $nin: demoIds },
      role: { $in: [UserRole.INFLUENCER, UserRole.BRAND, UserRole.VIDEOGRAPHER] },
      status: UserStatus.ACTIVE,
      email: { $not: /@example\.com$/i },
    })
      .select("firstName lastName avatar role city mobile createdAt")
      .lean()
  ).filter((u: any) => !isTestMobile(String(u.mobile || "")));
  const userById = new Map(users.map((u: any) => [String(u._id), u]));
  const ids = users.map((u: any) => u._id);

  const [influencers, brands, videographers] = await Promise.all([
    Influencer.find({ userId: { $in: ids }, status: "approved" })
      .select("userId city niches platforms.instagram.followers platforms.instagram.isInstagramVerified platforms.instagram.fullName")
      .lean(),
    Brand.find({ userId: { $in: ids }, status: "approved" }).select("userId companyName logo industry city").lean(),
    Videographer.find({ userId: { $in: ids }, status: "approved" })
      .select("userId city categories portfolio.thumbnail portfolio.url portfolio.portfolioType portfolio.isFeatured")
      .lean(),
  ]);

  const industryIds = brands.map((b: any) => b.industry).filter(Boolean);
  const industries = industryIds.length
    ? await Industry.find({ _id: { $in: industryIds } }).select("name").lean()
    : [];
  const industryName = new Map(industries.map((i: any) => [String(i._id), i.name]));

  const cards: Record<Role, ShowcaseCard[]> = { influencer: [], brand: [], videographer: [] };

  for (const p of influencers as any[]) {
    const u = userById.get(String(p.userId));
    if (!u || u.role !== UserRole.INFLUENCER) continue;
    const ig = p.platforms?.instagram || {};
    const name = fullName(u) || String(ig.fullName || "").trim();
    if (!name) continue;
    cards.influencer.push({
      id: String(p._id),
      role: "influencer",
      name,
      avatar: isHttpUrl(u.avatar) ? u.avatar : undefined,
      city: p.city || u.city || undefined,
      tags: cleanTags(p.niches || []),
      followers: ig.isInstagramVerified && Number(ig.followers) > 0 ? Number(ig.followers) : undefined,
      verified: !!ig.isInstagramVerified,
    });
  }

  for (const p of brands as any[]) {
    const u = userById.get(String(p.userId));
    if (!u || u.role !== UserRole.BRAND) continue;
    const name = String(p.companyName || "").trim() || fullName(u);
    if (!name) continue;
    cards.brand.push({
      id: String(p._id),
      role: "brand",
      name,
      avatar: isHttpUrl(p.logo) ? p.logo : isHttpUrl(u.avatar) ? u.avatar : undefined,
      city: p.city || u.city || undefined,
      tags: cleanTags([industryName.get(String(p.industry))], 1),
    });
  }

  for (const p of videographers as any[]) {
    const u = userById.get(String(p.userId));
    if (!u || u.role !== UserRole.VIDEOGRAPHER) continue;
    const name = fullName(u);
    if (!name) continue;
    const items = (p.portfolio || []) as any[];
    const featured = items.find((i) => i?.isFeatured && isHttpUrl(i?.thumbnail)) || items.find((i) => isHttpUrl(i?.thumbnail));
    const imagePost = items.find((i) => i?.portfolioType === "post" && isHttpUrl(i?.url));
    cards.videographer.push({
      id: String(p._id),
      role: "videographer",
      name,
      avatar: isHttpUrl(u.avatar) ? u.avatar : undefined,
      cover: featured?.thumbnail || imagePost?.url || undefined,
      city: p.city || u.city || undefined,
      tags: cleanTags(p.categories || []),
    });
  }

  // Profiles with a photo first, then the biggest verified audience, then the newest.
  const joinedAt = new Map<string, number>();
  for (const p of [...influencers, ...brands, ...videographers] as any[]) {
    joinedAt.set(String(p._id), new Date(userById.get(String(p.userId))?.createdAt || 0).getTime());
  }
  const createdAt = (c: ShowcaseCard) => joinedAt.get(c.id) || 0;
  const rank = (a: ShowcaseCard, b: ShowcaseCard) =>
    Number(!!(b.avatar || b.cover)) - Number(!!(a.avatar || a.cover)) ||
    (b.followers || 0) - (a.followers || 0) ||
    createdAt(b) - createdAt(a);

  return {
    influencers: cards.influencer.sort(rank).slice(0, limit),
    brands: cards.brand.sort(rank).slice(0, limit),
    videographers: cards.videographer.sort(rank).slice(0, limit),
  };
};

export const getWebShowcase = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? "12"), 10) || 12, 1), MAX_LIMIT);
    if (!cache || cache.limit !== limit || Date.now() - cache.at > CACHE_MS) {
      cache = { at: Date.now(), limit, data: await loadShowcase(limit) };
    }
    res.set("Cache-Control", "public, max-age=300");
    return res.status(200).json({ success: true, data: cache.data });
  } catch (error) {
    next(error);
  }
};
