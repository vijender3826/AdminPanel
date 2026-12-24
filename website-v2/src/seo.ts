import { APP_STORE_URL, CONTACT_EMAIL, FAQ, INSTAGRAM_URL, PLAY_STORE_URL } from "./content";
import { GUIDES } from "./guides";

export const SITE = `https://${import.meta.env.VITE_SITE_DOMAIN}`;

export interface Seo { title: string; description: string; noindex?: boolean }

/** One title and description per page. The build writes them into each HTML file; the app keeps them right between pages. */
const PAGES: Record<string, Seo> = {
  "/": { title: "CollabSkool | Influencer Marketing Platform in India",
    description: "Find paid and barter brand collaborations, hire influencers or book a videographer. CollabSkool connects creators and brands in India. Free on Android and iPhone." },
  "/influencers": { title: "Brand Collaborations for Influencers in India | CollabSkool",
    description: "Find paid and barter brand campaigns that fit your audience. Connect Instagram insights, build a portfolio and apply from the CollabSkool app." },
  "/brands": { title: "Hire Influencers in India for Your Brand | CollabSkool",
    description: "Post a campaign brief, compare influencer portfolios and Instagram insights, and choose creators or videographers for your brand on CollabSkool." },
  "/videographers": { title: "Videographer Work: Reels and Brand Shoots | CollabSkool",
    description: "Show your reels and edits, find product shoots, launches and brand video projects in India, and apply to briefs from the CollabSkool app." },
  "/about": { title: "About CollabSkool | Our Story and Founder",
    description: "CollabSkool connects creators, videographers, influencers and brands in India. Meet founder Vijender Reddy Sirrappu and read how the platform began." },
  "/contact": { title: "Contact CollabSkool | Campaigns and Support",
    description: "Contact the CollabSkool team about a brand campaign, a creator account or app support. Send a message or email team@collabskool.com." },
  "/pricing": { title: "Pricing and Creator Plans | CollabSkool",
    description: "CollabSkool is free to download. Compare creator plans, see what each one includes and learn how paid and barter campaign budgets work." },
  "/download": { title: "Download the CollabSkool App | Android and iPhone",
    description: "Get the CollabSkool app free on Google Play or the App Store. Find brand campaigns, hire creators, book videographers and request shoutouts." },
  "/blog": { title: "Influencer Marketing Guides for India | CollabSkool",
    description: "Practical guides for creators, brands and videographers in India: get brand collaborations, write a campaign brief, plan a shoot and label ads correctly." },
  "/auto-dm": { title: "Instagram AutoDM (Coming Soon) | CollabSkool",
    description: "Automated Instagram replies for creators are planned for CollabSkool. See what is planned and what you can already do in the app today." },
  "/careers": { title: "Careers and Creative Work | CollabSkool",
    description: "Ask about roles on the CollabSkool team, or find paid collaborations, barter campaigns and video projects as a creator or videographer." },
};
for (const g of GUIDES) PAGES[`/blog/${g.slug}`] = { title: g.metaTitle, description: g.description };

const clean = (path: string) => path.replace(/\/+$/, "") || "/";

export function pageSeo(path: string): Seo {
  const page = PAGES[clean(path)];
  if (page) return page;
  return path.startsWith("/p/")
    ? { title: "Open this profile in CollabSkool", description: "Open this creator profile in the CollabSkool app.", noindex: true }
    : { title: "Page not found | CollabSkool", description: "This page doesn’t exist.", noindex: true };
}

/** Pages the build turns into HTML files. */
export const PRERENDER = Object.keys(PAGES);
/** Static files in public/, served without .html */
const POLICIES = ["/privacy-policy", "/terms-and-conditions", "/refund-policy", "/child-safety-standards", "/delete-account", "/data-deletion"];

export function sitemap() {
  const rows = [...PRERENDER, ...POLICIES].map(path => {
    const guide = GUIDES.find(g => path === `/blog/${g.slug}`);
    return `  <url><loc>${SITE}${path}</loc>${guide ? `<lastmod>${guide.updated}</lastmod>` : ""}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}
export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;

/** Facts for search engines (schema.org). Only things the page or the stores really say: no ratings, no invented numbers. */
function facts(path: string) {
  const org = { "@id": `${SITE}/#organization` };
  const out: object[] = [];
  if (path === "/") out.push(
    { "@type": "Organization", ...org, name: "CollabSkool", alternateName: "Collab Skool", legalName: "Collabskool Private Limited",
      url: `${SITE}/`, logo: `${SITE}/brand/logo-mark.png`, email: CONTACT_EMAIL, areaServed: "IN",
      founder: { "@type": "Person", name: "Vijender Reddy Sirrappu" }, sameAs: [INSTAGRAM_URL, PLAY_STORE_URL, APP_STORE_URL] },
    { "@type": "WebSite", "@id": `${SITE}/#website`, name: "CollabSkool", alternateName: ["Collab Skool", "collabskool.com"], url: `${SITE}/`, inLanguage: "en-IN", publisher: org },
    { "@type": "FAQPage", mainEntity: FAQ.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  );
  if (path === "/" || path === "/download") out.push({ "@type": "MobileApplication", name: "CollabSkool", operatingSystem: "Android, iOS", applicationCategory: "BusinessApplication",
    description: PAGES["/download"].description, url: `${SITE}/download`, installUrl: [PLAY_STORE_URL, APP_STORE_URL], offers: { "@type": "Offer", price: "0", priceCurrency: "INR" }, publisher: org });
  const guide = GUIDES.find(g => path === `/blog/${g.slug}`);
  if (guide) out.push(
    { "@type": "Article", headline: guide.title.replace(/\.$/, ""), description: guide.description, datePublished: guide.updated, dateModified: guide.updated,
      image: `${SITE}/brand/og-image.jpg`, inLanguage: "en-IN", mainEntityOfPage: SITE + path,
      author: { "@type": "Organization", name: "CollabSkool", url: `${SITE}/about` }, publisher: { "@type": "Organization", ...org, name: "CollabSkool", logo: `${SITE}/brand/logo-mark.png` } },
    { "@type": "BreadcrumbList", itemListElement: [["Home", "/"], ["Guides", "/blog"], [guide.title.replace(/\.$/, ""), path]]
      .map(([name, to], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + to })) },
  );
  return out.length ? { "@context": "https://schema.org", "@graph": out } : null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** The <head> tags of one page, as HTML. */
export function headHtml(path: string) {
  const { title, description, noindex } = pageSeo(path), url = SITE + clean(path), data = facts(clean(path));
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    noindex ? `<meta name="robots" content="noindex" />` : `<meta name="robots" content="index, follow, max-image-preview:large" />\n    <link rel="canonical" href="${url}" />`,
    `<meta property="og:site_name" content="CollabSkool" />`,
    `<meta property="og:type" content="${path.startsWith("/blog/") ? "article" : "website"}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    ...(noindex ? [] : [`<meta property="og:url" content="${url}" />`]),
    `<meta property="og:image" content="${SITE}/brand/og-image.jpg" />`,
    `<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(data ? [`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`] : []),
  ].join("\n    ");
}

/** Keeps the head right while visitors move between pages inside the app. */
export function applySeo(path: string) {
  const { title, description, noindex } = pageSeo(path), url = SITE + clean(path), head = document.head;
  document.title = title;
  const set = (selector: string, content: string) => head.querySelector(selector)?.setAttribute("content", content);
  set('meta[name="description"]', description);
  set('meta[name="robots"]', noindex ? "noindex" : "index, follow, max-image-preview:large");
  set('meta[property="og:title"]', title); set('meta[property="og:description"]', description); set('meta[property="og:url"]', url);
  let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (noindex) return link?.remove();
  if (!link) { link = document.createElement("link"); link.rel = "canonical"; head.append(link); }
  link.href = url;
}
