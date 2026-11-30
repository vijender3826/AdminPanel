import { logger } from "../config/logger";
import { config as manualConfig } from "../config/config";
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

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // ApiError sets `statusCode`; other libs (http-errors, body-parser) set `status`.
  const rawStatus = Number(err.statusCode || err.status);
  const statusCode =
    Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
      ? rawStatus
      : 500;
  const message = err.message || "Internal Server Error";

  // Log detailed error info with request path and method
  logger.error(
    `[${new Date().toISOString()}] Error on ${req.method} ${normalizeRequestUrl(req.originalUrl)
    } - Status: ${statusCode} - Message: ${message}`,
    { stack: err.stack }
  );

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    // Structured details from ApiError (e.g. { code: "ROLE_CONFLICT", existingRole })
    ...(err.data != null && { data: err.data }),
    // Include stack trace only in development for debugging
    ...(manualConfig.env === "development" && { stack: err.stack }),
    timestamp: new Date().toISOString(),
    path: normalizeRequestUrl(req.originalUrl),
  });
};
