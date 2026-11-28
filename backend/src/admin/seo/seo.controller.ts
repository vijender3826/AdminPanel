import ApiError from "../../utils/ApiError";
import { SeoMeta } from "../../modals/seo.model";
import ApiResponse from "../../utils/ApiResponse";
import { NextFunction, Request, Response } from "express";
import { CommonService } from "../../services/common.services";
import { config } from "../../config/config";

const SeoService = new CommonService(SeoMeta);
const GLOBAL_SEO_SLUG = "global";
const getFrontendBaseUrl = () => String(config.frontendUrl || "").replace(/\/$/, "");
const PAGE_PATHS: Record<string, string> = {
  home: "/index.html",
  index: "/index.html",
  "about-us": "/about-us.html",
  blogs: "/blogs.html",
  "blog-detail": "/blog-detail.html",
  "contact-us": "/contact-us.html",
  enquiry: "/enquiry.html",
  "privacy-policy": "/privacy-policy.html",
  "terms-and-conditions": "/terms-and-conditions.html",
  "refund-policy": "/refund-policy.html",
};

const normalizeSlug = (slug?: string) =>
  String(slug || GLOBAL_SEO_SLUG).trim().toLowerCase();

const mergeSeoData = (globalSeo: any, pageSeo: any, requestedSlug: string) => {
  const globalOnlyFields = {
    favicon: globalSeo?.favicon || "",
    googleTagManagerId: globalSeo?.googleTagManagerId || "",
    googleTagManagerHeadId: globalSeo?.googleTagManagerHeadId || "",
    googleTagManagerBodyId: globalSeo?.googleTagManagerBodyId || "",
    robotsTxt: globalSeo?.robotsTxt || "",
    sitemapXml: globalSeo?.sitemapXml || "",
    instagramUrl: globalSeo?.instagramUrl || "",
    youtubeUrl: globalSeo?.youtubeUrl || "",
    linkedinUrl: globalSeo?.linkedinUrl || "",
  };

  const merged = {
    ...(globalSeo || {}),
    ...(pageSeo || {}),
  };

  const pageSlug = normalizeSlug(requestedSlug || pageSeo?.pageSlug || globalSeo?.pageSlug);
  const pagePath = PAGE_PATHS[pageSlug] || `/${pageSlug}.html`;
  const siteTitleTemplate =
    pageSeo?.siteTitleTemplate ||
    globalSeo?.siteTitleTemplate ||
    "%s | CollabSkool";
  const title = pageSeo?.metaTitle || globalSeo?.metaTitle || "CollabSkool";
  const metaDescription = pageSeo?.metaDescription || globalSeo?.metaDescription || "";
  const ogTitle =
    pageSeo?.ogTitle ||
    pageSeo?.metaTitle ||
    globalSeo?.ogTitle ||
    globalSeo?.metaTitle ||
    title;
  const ogDescription =
    pageSeo?.ogDescription ||
    pageSeo?.metaDescription ||
    globalSeo?.ogDescription ||
    globalSeo?.metaDescription ||
    metaDescription;
  const ogImage = pageSeo?.ogImage || globalSeo?.ogImage || "";
  const ogUrl = pageSeo?.ogUrl || globalSeo?.ogUrl || `${getFrontendBaseUrl()}${pagePath}`;
  const ogType = pageSeo?.ogType || globalSeo?.ogType || "website";
  const twitterTitle =
    pageSeo?.twitterTitle ||
    pageSeo?.ogTitle ||
    pageSeo?.metaTitle ||
    globalSeo?.twitterTitle ||
    globalSeo?.ogTitle ||
    globalSeo?.metaTitle ||
    title;
  const twitterDescription =
    pageSeo?.twitterDescription ||
    pageSeo?.ogDescription ||
    pageSeo?.metaDescription ||
    globalSeo?.twitterDescription ||
    globalSeo?.ogDescription ||
    globalSeo?.metaDescription ||
    metaDescription;
  const twitterImage = pageSeo?.twitterImage || pageSeo?.ogImage || globalSeo?.twitterImage || globalSeo?.ogImage || "";
  const twitterCard = pageSeo?.twitterCard || globalSeo?.twitterCard || (twitterImage ? "summary_large_image" : "summary");

  return {
    ...merged,
    pageSlug,
    title: siteTitleTemplate.includes("%s")
      ? siteTitleTemplate.replace("%s", title)
      : `${title} | ${siteTitleTemplate}`,
    metaTitle: title,
    metaDescription,
    metaKeywords: pageSeo?.metaKeywords || globalSeo?.metaKeywords || [],
    canonicalUrl:
      pageSeo?.canonicalUrl ||
      globalSeo?.canonicalUrl ||
      `${getFrontendBaseUrl()}${pagePath}`,
    noIndex: Boolean(pageSeo?.noIndex ?? globalSeo?.noIndex ?? false),
    noFollow: Boolean(pageSeo?.noFollow ?? globalSeo?.noFollow ?? false),
    ogTitle,
    ogDescription,
    ogImage,
    ogUrl,
    ogType,
    twitterTitle,
    twitterDescription,
    twitterImage,
    twitterCard,
    ...globalOnlyFields,
    pagePath,
  };
};

const buildPublicSeoResponse = async (slug?: string) => {
  const normalizedSlug = normalizeSlug(slug);
  const [globalSeo, pageSeo] = await Promise.all([
    SeoMeta.findOne({ pageSlug: GLOBAL_SEO_SLUG }).lean(),
    normalizedSlug === GLOBAL_SEO_SLUG
      ? Promise.resolve(null)
      : SeoMeta.findOne({ pageSlug: normalizedSlug }).lean(),
  ]);

  if (!globalSeo && !pageSeo) {
    return {
      pageSlug: normalizedSlug,
      title: "CollabSkool",
      metaTitle: "CollabSkool",
      metaDescription: "",
      metaKeywords: [],
      ogTitle: "CollabSkool",
      ogDescription: "",
      ogImage: "",
      ogUrl: `${getFrontendBaseUrl()}/`,
      ogType: "website",
      twitterTitle: "CollabSkool",
      twitterDescription: "",
      twitterImage: "",
      twitterCard: "summary",
      canonicalUrl: `${getFrontendBaseUrl()}/`,
      noIndex: false,
      noFollow: false,
      favicon: "",
      googleTagManagerId: "",
      googleTagManagerHeadId: "",
      googleTagManagerBodyId: "",
      robotsTxt: "",
      sitemapXml: "",
      instagramUrl: "",
      youtubeUrl: "",
      linkedinUrl: "",
      pagePath: normalizedSlug === GLOBAL_SEO_SLUG ? "/index.html" : `/${normalizedSlug}.html`,
    };
  }

  return mergeSeoData(globalSeo, pageSeo || null, normalizedSlug);
};

export class SeoController {
  static async createSeo(req: Request, res: Response, next: NextFunction) {
    try {
      req.body.pageSlug = normalizeSlug(req.body.pageSlug);
      const result = await SeoService.create(req.body);
      if (!result) {
        return res
          .status(400)
          .json(new ApiError(400, "Failed to create SEO meta"));
      }
      return res
        .status(201)
        .json(new ApiResponse(201, result, "Created successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getAllSeo(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SeoService.getAll(req.query);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getSeoById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SeoService.getById(req.params.id, false);
      if (!result) {
        return res.status(404).json(new ApiError(404, "SEO meta not found"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Data fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async updateSeoById(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.pageSlug) {
        req.body.pageSlug = normalizeSlug(req.body.pageSlug);
      }
      const result = await SeoService.updateById(req.params.id, req.body);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to update SEO meta"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Updated successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async deleteSeoById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SeoService.deleteById(req.params.id);
      if (!result) {
        return res
          .status(404)
          .json(new ApiError(404, "Failed to delete SEO meta"));
      }
      return res
        .status(200)
        .json(new ApiResponse(200, result, "Deleted successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getSeoBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await buildPublicSeoResponse(req.params.pageSlug);
      return res
        .status(200)
        .json(new ApiResponse(200, result, "SEO settings fetched successfully"));
    } catch (err) {
      next(err);
    }
  }

  static async getRobotsTxt(req: Request, res: Response, next: NextFunction) {
    try {
    const seo = await buildPublicSeoResponse(GLOBAL_SEO_SLUG);
      const robots = seo.robotsTxt?.trim() || [
        "User-agent: *",
        `Allow: /`,
        `Sitemap: ${getFrontendBaseUrl()}/sitemap.xml`,
      ].join("\n");

      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.status(200).send(robots);
    } catch (err) {
      next(err);
    }
  }

  static async getSitemapXml(req: Request, res: Response, next: NextFunction) {
    try {
      const records = await SeoMeta.find({})
        .select("pageSlug canonicalUrl noIndex sitemapXml")
        .lean();

      const customSitemap = records.find(
        (record: any) => record.pageSlug === GLOBAL_SEO_SLUG && record.sitemapXml,
      )?.sitemapXml;

      if (customSitemap) {
        res.setHeader("Content-Type", "application/xml; charset=utf-8");
        return res.status(200).send(customSitemap);
      }

      const urls = records
        .filter((record) => record.pageSlug && record.pageSlug !== GLOBAL_SEO_SLUG && !record.noIndex)
        .map((record) => {
          const path = PAGE_PATHS[normalizeSlug(record.pageSlug)] || `/${normalizeSlug(record.pageSlug)}.html`;
          const loc = record.canonicalUrl || `${getFrontendBaseUrl()}${path}`;
          return `<url><loc>${loc}</loc></url>`;
        });

      const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      return res.status(200).send(body);
    } catch (err) {
      next(err);
    }
  }
}
