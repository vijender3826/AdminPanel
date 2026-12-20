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
 * Profile cards for the marketing website: real, active accounts with an approved role profile.
 *
 * Only display fields leave the server (name, photo, city, a few tags, follower count): no contact details,
 * Instagram tokens or media. Test-login numbers and @example.com accounts are never real cards.
 *
 * While a role has fewer than SAMPLES_UNTIL real profiles, it is topped up with the `npm run seed:demo`
 * accounts (demo_seed_records) marked `sample: true`, so the website can label them. Samples carry no photo of
 * a person (the demo portraits are stock photos of real people), no follower count and no verified badge.
 * They disappear on their own once a role has enough real profiles.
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
  sample?: boolean;
}
type Cards = Record<Role, ShowcaseCard[]>;

const CACHE_MS = 5 * 60 * 1000;
const MAX_LIMIT = 24;
const SAMPLES_UNTIL = 4;
let cache: { at: number; limit: number; data: Record<string, ShowcaseCard[]> } | null = null;

const ROLES = [UserRole.INFLUENCER, UserRole.BRAND, UserRole.VIDEOGRAPHER];
const isHttpUrl = (v: unknown): v is string => typeof v === "string" && /^https?:\/\//i.test(v.trim());
// Hide free-text junk ("ru4", "") but keep real labels such as "Food & Travel" or "Social Media Reels".
const cleanTags = (values: unknown[], max = 2) =>
  [...new Set(values.filter((v): v is string => typeof v === "string").map((v) => v.trim()))]
    .filter((v) => /^[\p{L}][\p{L} &/'-]{2,28}$/u.test(v))
    .slice(0, max);
const fullName = (u: any) => [u?.firstName, u?.lastName].map((s) => String(s || "").trim()).filter(Boolean).join(" ");
const isTestMobile = (mobile: string) =>
  config.testLogin.mobiles.includes(mobile) || config.testLogin.mobilePrefixes.some((p) => mobile.startsWith(p));

/** Cards for the given users' approved role profiles, best first (photo, verified audience, newest). */
const buildCards = async (users: any[], sample: boolean): Promise<Cards> => {
  const cards: Cards = { influencer: [], brand: [], videographer: [] };
  if (!users.length) return cards;
  const userById = new Map(users.map((u) => [String(u._id), u]));
  const ids = users.map((u) => u._id);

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
  const industries = industryIds.length ? await Industry.find({ _id: { $in: industryIds } }).select("name").lean() : [];
  const industryName = new Map(industries.map((i: any) => [String(i._id), i.name]));
  const joinedAt = new Map<string, number>();
  const ownerOf = (p: any, role: UserRole) => {
    const u = userById.get(String(p.userId));
    if (!u || u.role !== role) return null;
    joinedAt.set(String(p._id), new Date(u.createdAt || 0).getTime());
    return u;
  };

  for (const p of influencers as any[]) {
    const u = ownerOf(p, UserRole.INFLUENCER);
    const ig = p.platforms?.instagram || {};
    const name = u && (fullName(u) || String(ig.fullName || "").trim());
    if (!name) continue;
    cards.influencer.push({
      id: String(p._id),
      role: "influencer",
      name,
      avatar: !sample && isHttpUrl(u.avatar) ? u.avatar : undefined,
      city: p.city || u.city || undefined,
      tags: cleanTags(p.niches || []),
      followers: !sample && ig.isInstagramVerified && Number(ig.followers) > 0 ? Number(ig.followers) : undefined,
      verified: !sample && !!ig.isInstagramVerified,
      ...(sample && { sample: true }),
    });
  }

  for (const p of brands as any[]) {
    const u = ownerOf(p, UserRole.BRAND);
    const name = u && (String(p.companyName || "").trim() || fullName(u));
    if (!name) continue;
    cards.brand.push({
      id: String(p._id),
      role: "brand",
      name,
      // a sample brand keeps only its generated logo, never the demo contact person's portrait
      avatar: isHttpUrl(p.logo) ? p.logo : !sample && isHttpUrl(u.avatar) ? u.avatar : undefined,
      city: p.city || u.city || undefined,
      tags: cleanTags([industryName.get(String(p.industry))], 1),
      ...(sample && { sample: true }),
    });
  }

  for (const p of videographers as any[]) {
    const u = ownerOf(p, UserRole.VIDEOGRAPHER);
    const name = u && fullName(u);
    if (!name) continue;
    const items = (p.portfolio || []) as any[];
    const featured = items.find((i) => i?.isFeatured && isHttpUrl(i?.thumbnail)) || items.find((i) => isHttpUrl(i?.thumbnail));
    const imagePost = items.find((i) => i?.portfolioType === "post" && isHttpUrl(i?.url));
    cards.videographer.push({
      id: String(p._id),
      role: "videographer",
      name,
      avatar: !sample && isHttpUrl(u.avatar) ? u.avatar : undefined,
      cover: sample ? undefined : featured?.thumbnail || imagePost?.url || undefined,
      city: p.city || u.city || undefined,
      tags: cleanTags(p.categories || []),
      ...(sample && { sample: true }),
    });
  }

  const rank = (a: ShowcaseCard, b: ShowcaseCard) =>
    Number(!!(b.avatar || b.cover)) - Number(!!(a.avatar || a.cover)) ||
    (b.followers || 0) - (a.followers || 0) ||
    (joinedAt.get(b.id) || 0) - (joinedAt.get(a.id) || 0);
  (Object.keys(cards) as Role[]).forEach((r) => cards[r].sort(rank));
  return cards;
};

const loadShowcase = async (limit: number): Promise<Record<string, ShowcaseCard[]>> => {
  const demo = await mongoose.connection
    .db!.collection("demo_seed_records")
    .findOne({ model: "User" }, { projection: { ids: 1 } });
  const demoIds = ((demo?.ids as mongoose.Types.ObjectId[]) || []).map((id) => new mongoose.Types.ObjectId(String(id)));
  const fields = "firstName lastName avatar role city mobile createdAt";

  const [realUsers, demoUsers] = await Promise.all([
    User.find({ _id: { $nin: demoIds }, role: { $in: ROLES }, status: UserStatus.ACTIVE, email: { $not: /@example\.com$/i } })
      .select(fields)
      .lean(),
    demoIds.length
      ? User.find({ _id: { $in: demoIds }, role: { $in: ROLES }, status: UserStatus.ACTIVE }).select(fields).lean()
      : Promise.resolve([]),
  ]);
  const [real, samples] = await Promise.all([
    buildCards(realUsers.filter((u: any) => !isTestMobile(String(u.mobile || ""))), false),
    buildCards(demoUsers, true),
  ]);

  const pick = (role: Role) => {
    const list = real[role].slice(0, limit);
    return list.length >= SAMPLES_UNTIL ? list : [...list, ...samples[role]].slice(0, limit);
  };
  return { influencers: pick("influencer"), brands: pick("brand"), videographers: pick("videographer") };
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
