// Marketing is deliberately narrower than app search. Never use a User ID as a profile ID.
export type Role = "influencer" | "brand" | "videographer";
export const PROMO_LIMIT = 2;
export const roles: Role[] = ["influencer", "brand", "videographer"];

export interface Listing {
  _id: { toString(): string };
  name: string;
  avatar?: string;
  city?: string;
  tags?: unknown[];
  followers?: number;
  verified?: boolean;
}

const cleanText = (value: unknown) => typeof value === "string" ? value.trim() : "";
const mediaUrl = (value: unknown) => {
  const url = cleanText(value);
  return /^https:\/\/[^\s@/?#]+\//i.test(url) || /^\/uploads\//.test(url) ? url : undefined;
};

export function toCard(role: Role, row: Listing) {
  const verified = role === "influencer" && row.verified === true;
  const tags = Array.isArray(row.tags) ? row.tags.map(cleanText)
    .filter(t => /^[\p{L}][\p{L} &/'-]{2,28}$/u.test(t)) : [];
  return {
    id: String(row._id), role, name: cleanText(row.name), avatar: mediaUrl(row.avatar),
    city: cleanText(row.city) || undefined, tags: [...new Set(tags)].slice(0, 2),
    ...(verified && { verified: true, followers: Number(row.followers) > 0 ? Number(row.followers) : undefined }),
  };
}

function publicProfile(role: Role) {
  return {
    status: "approved",
    ...(role === "videographer" && { visibility: "public" }),
    ...(role === "influencer" && { "platforms.instagram.isPrivate": { $ne: true } }),
    "owner.role": role,
    "owner.status": "active",
  };
}

// A test login, matching name or stock photo alone is never evidence of a seed.
export function exampleFilter(role: Role, owners: unknown[], profiles: unknown[]) {
  return {
    ...publicProfile(role),
    _id: { $in: profiles },
    userId: { $in: owners },
    "owner.email": role === "brand" ? /^hello@[a-z0-9]+\.example\.com$/i
      : role === "influencer" ? /^[a-z-]+\.[a-z-]+1\d+@example\.com$/i : /^[a-z-]+\.[a-z-]+2\d+@example\.com$/i,
    ...(role !== "brand" && { "owner.avatar": /(?:\/|%2f)demo(?:\/|%2f)avatars(?:\/|%2f)indian-portraits-20261221(?:\/|%2f)/i }),
  };
}

export function promotionFilter(role: Role, demoIds: unknown[], mobiles: string[], prefixes: string[]) {
  const excluded = [
    ...mobiles,
    ...prefixes.filter(Boolean).map(p => new RegExp("^" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))),
  ];
  return {
    ...publicProfile(role),
    userId: { $nin: demoIds },
    "owner.email": { $not: /@(?:(?:[a-z0-9-]+\.)*example\.com|collab\.local)$|^seed\.marketplace\./i },
    "owner.mobile": { $nin: excluded },
  };
}
