import "colors";
import app from "./app";
import jwt from "jsonwebtoken";
import { config } from "dotenv";
import { createServer } from "http";
import { logger } from "./config/logger";
import connectDB from "./config/database";
import { User } from "./modals/user.model";
import { Server as HttpServer } from "http";
import { Server as IOServer } from "socket.io";
import { watchEnvFile } from "./config/envWatcher";
import { configureSocket } from "./config/socket.io";
import { config as manualConfig } from "./config/config";
import { registerChatHandlers } from "./config/chat.socket";
import { PlatformPricingSettingsService } from "./services/platformPricingSettings.service";

// Load environment variables
config();
watchEnvFile();

const port = manualConfig.port;
const dbUrl = manualConfig.db.url;

// Validate necessary environment variables
if (!port || !dbUrl) {
  logger.error("Missing required environment variables. Exiting...");
  process.exit(1);
}

// Create HTTP server from Express app
const httpServer: HttpServer = createServer(app);

// Initialize Socket.IO with the HTTP server
configureSocket(httpServer, app);

// --- CHAT SOCKET.IO ---
const chatIo = new IOServer(httpServer, {
  path: "/chat",
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

chatIo.use(async (socket, next) => {
  try {
    const tokenCandidate =
      (socket.handshake.auth?.token as string | undefined) ||
      (socket.handshake.headers?.authorization as string | undefined) ||
      (socket.handshake.query?.token as string | undefined);

    if (!tokenCandidate) {
      return next(new Error("Unauthorized"));
    }

    const sanitizedToken = tokenCandidate.startsWith("Bearer ")
      ? tokenCandidate.slice(7)
      : tokenCandidate;

    if (!sanitizedToken) {
      return next(new Error("Unauthorized"));
    }

    const decoded = jwt.verify(sanitizedToken, manualConfig.jwt.secret) as any;

    if (!decoded?._id) {
      return next(new Error("Unauthorized"));
    }

    const user = await User.findById(decoded._id)
      .select("_id firstName lastName username avatar email")
      .lean();

    if (!user) {
      return next(new Error("Unauthorized"));
    }

    (socket as any).user = {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      avatar: user.avatar,
      email: user.email,
      role: decoded.role || "user",
    };

    next();
  } catch (error) {
    logger.error(`Chat socket auth failed: ${(error as Error).message}`);
    next(new Error("Unauthorized"));
  }
});

chatIo.on("connection", (socket) => {
  logger.info(`🔌 Chat socket connected: ${(socket as any).user?._id}`);
  registerChatHandlers(chatIo, socket);
});

// Graceful shutdown
const shutdown = (): void => {
  logger.info("Shutting down the server...");
  httpServer.close(() => {
    logger.info("Server closed.");
    process.exit(0);
  });

  // Force shutdown after 10 seconds if it doesn't shut down properly
  setTimeout(() => {
    logger.error("Forcing shutdown after timeout.");
    process.exit(1);
  }, 10000).unref(); // Prevent blocking the event loop
};

// Handle unexpected errors
process.on("uncaughtException", (err: Error) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  process.exit(1); // Exit the process to avoid inconsistent state
});

process.on("unhandledRejection", (reason: any) => {
  logger.error(`Unhandled Promise Rejection: ${reason}`);
  process.exit(1); // Exit the process to avoid inconsistent state
});

// Gracefully handle SIGTERM and SIGINT signals
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// Connect to the database and start the server
const startServer = async (): Promise<void> => {
  try {
    await connectDB(); // Establish database connection
    await PlatformPricingSettingsService.loadSettings();
    httpServer.listen(port, () => {
      logger.info(`Server is running at http://localhost:${port}`.blue);
    });
  } catch (err: any) {
    logger.error(`Failed to start the server: ${err.message}`);
    process.exit(1);
  }
};

startServer();
