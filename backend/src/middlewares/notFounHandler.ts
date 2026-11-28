import { Request, Response, NextFunction } from "express";

const normalizeRequestUrl = (value: string): string => {
  let url = (value || "").trim();
  if (!url) return "/";

  url = url.replace(/\\/g, "/");
  url = url.replace(/\/{2,}/g, "/");

  if (!url.startsWith("/")) {
    url = `/${url}`;
  }

  if (url.startsWith("/api") && !url.startsWith("/api/")) {
    url = url.replace(/^\/api/, "/api/");
  }

  return url;
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.status(404).json({
    success: false,
    method: req.method,
    url: normalizeRequestUrl(req.originalUrl),
    message: "Route Not Found",
    timestamp: new Date().toISOString(),
  });
};
