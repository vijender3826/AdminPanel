export type ProfileRole = "influencer" | "videographer" | "brand";
export const isProfileId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{24}$/.test(id);
export const isProfileRole = (role?: string): role is ProfileRole =>
  role === "influencer" || role === "videographer" || role === "brand";

export function profileLink(role: ProfileRole, id: string) {
  // Alternate the two associated hosts so Safari treats a tap as a cross-host link.
  // Local development and previews stay on their own origin.
  const url = new URL(`/p/${role}/${id}`, location.origin);
  const domain = import.meta.env.VITE_SITE_DOMAIN;
  if (domain && location.hostname === domain) url.hostname = "www." + domain;
  else if (domain && location.hostname === "www." + domain) url.hostname = domain;
  return url.href;
}
