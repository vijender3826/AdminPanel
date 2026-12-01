/**
 * Vercel (serverless) entry point. Used only by api/index.js; local/VPS still runs src/server.ts.
 * Socket.IO (chat, live admin notifications) cannot run here: serverless functions keep no open connections.
 */
import type { IncomingMessage, ServerResponse } from "http";
import app from "./app";
import connectDB from "./config/database";
import { logger } from "./config/logger";
import { PlatformPricingSettingsService } from "./services/platformPricingSettings.service";

let ready: Promise<void> | null = null;

const ensureReady = () => {
  if (!ready) {
    ready = (async () => {
      await connectDB();
      await PlatformPricingSettingsService.loadSettings();
    })().catch((err) => {
      ready = null; // retry on the next request
      throw err;
    });
  }
  return ready;
};

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await ensureReady();
  } catch (err: any) {
    logger.error(`Startup failed: ${err?.message || err}`);
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ success: false, message: "Service temporarily unavailable" }));
    return;
  }
  return app(req as any, res as any);
}
