import "colors";
import path from "path";
import cors from "cors";
import colors from "colors";
import helmet from "helmet";
import express from "express";
import { waitUntil } from "@vercel/functions";
import routes from "./routes";
import cookieParser from "cookie-parser";
import { logger } from "./config/logger";
import { config } from "./config/config";
import { SeoController } from "./admin/seo/seo.controller";
import { asyncHandler } from "./utils/asyncHandler";
import { ipBlocker } from "./config/ipBlocker";
import { limiter } from "./middlewares/limiter";
import { corsOptions } from "./middlewares/corsMiddleware";
import { notFoundHandler } from "./middlewares/notFounHandler";
import { globalErrorHandler } from "./middlewares/errorHandler";

const app = express();

app.use(ipBlocker);
app.use(cookieParser());

// Middleware
app.use(helmet());
if (config.cors.enabled) app.use(cors(corsOptions));
else console.log("⚠️  CORS is disabled by config");

if (config.security.rateLimitEnabled) {
  app.set("trust proxy", 1);
  app.use(limiter);
  console.log("✅ Rate limiter enabled");
}

// Middleware for parsing JSON and URL-encoded bodies
app.use(
  express.json({
    limit: "1mb", // creator-leads CSV import sends up to 512 KB of text
    verify: (req, _res, buf) => {
      const originalUrl = ((req as express.Request).originalUrl || "").toString();
      if (originalUrl.startsWith("/api/shoutout/payment/webhook")) {
        (req as any).rawBody = buf.toString("utf8");
      }
    },
  }),
);
app.use(express.urlencoded({ extended: true }));

// Serve locally stored uploads when S3 is disabled
app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "src", "public", "uploads"))
);

// Logging Middleware
import mongoose from "mongoose";

// Add to your global middleware stack
app.use(
  async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    (req as any).mongoSession = session;

    const startTime = process.hrtime();

    res.on("finish", async () => {
      const diff = process.hrtime(startTime);
      const responseTime = (diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2);

      const fetchStatus = () => {
        if (res.statusCode >= 500) return colors.red(`${res.statusCode}`);
        if (res.statusCode >= 400) return colors.yellow(`${res.statusCode}`);
        if (res.statusCode >= 300) return colors.cyan(`${res.statusCode}`);
        if (res.statusCode >= 200) return colors.green(`${res.statusCode}`);
        return colors.white(`${res.statusCode}`);
      };

      // ✅ Auto-commit transaction for 2xx responses.
      // waitUntil keeps a serverless function (Vercel) alive until the commit finishes; no-op elsewhere.
      const finalize = (async () => {
        try {
          if (res.statusCode >= 200 && res.statusCode < 400)
            await session.commitTransaction();
          else await session.abortTransaction();
        } catch (err) {
          console.log("❌ Error finalizing transaction:", err);
        } finally {
          await session.endSession();
        }
      })();
      waitUntil(finalize);
      await finalize;

      logger.info(
        `${"METHOD:".blue} ${req.method.yellow} - ${"URL:".blue} ${
          req.originalUrl.yellow
        } - ${"STATUS:".blue} ${fetchStatus()} - ${"Response Time:".blue} ${
          responseTime.magenta
        } ${"ms".magenta}`
      );
    });
    next();
  }
);

// Handle Public API Routes
app.use("/api", routes);

// Serve SEO files at the root as well so crawlers and static deployments can reach them.
app.get("/robots.txt", asyncHandler(SeoController.getRobotsTxt));
app.get("/robot.txt", asyncHandler(SeoController.getRobotsTxt));
app.get("/sitemap.xml", asyncHandler(SeoController.getSitemapXml));

// Handle Get Images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Handle 404 errors
app.use(notFoundHandler);

// Handle global errors
app.use(globalErrorHandler);

export default app;
