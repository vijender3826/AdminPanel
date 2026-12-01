import { CorsOptions } from "cors";
import { config } from "../config/config";

const LOCALHOST_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export const isOriginAllowed = (origin: string): boolean =>
  config.cors.allowedOrigins.includes(origin) ||
  (config.cors.allowLocalhost && LOCALHOST_ORIGIN.test(origin));

export const corsOptions: CorsOptions = {
  origin: (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void
  ) => {
    if (!origin) {
      // Allow requests from mobile apps, Postman, curl, etc.
      return callback(null, true);
    }

    if (isOriginAllowed(origin)) {
      return callback(null, true);
    } else {
      console.log(`[CORS BLOCKED] Origin: ${origin} (add it to ALLOWED_ORIGINS in .env)`);
      return callback(
        new Error(`CORS policy: Origin ${origin} is not allowed.`)
      );
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  credentials: true,
  optionsSuccessStatus: 204,
};
