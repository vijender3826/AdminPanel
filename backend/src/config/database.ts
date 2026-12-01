import "colors";
import figlet from "figlet";
import mongoose from "mongoose";
import { logger } from "./logger";
import { config } from "./config";
import { config as envConfig } from "dotenv";
import { MongoClient, ServerApiVersion } from "mongodb";
import { createDefaultAdmin } from "../utils/createDefaultAdmin";

envConfig();

const connectDB = async () => {
  try {
    const dbURL = config.db.url;
    const dbName = config.db.name;

    if (!dbURL || !dbName) {
      throw new Error("❌ Missing DB_URL or DB_NAME in configuration.");
    }

    const uri = `${dbURL}/${dbName}`;
    const client = new MongoClient(uri, {
      serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
      },
    });

    try {
      await client.connect();
      await client.db(dbName).command({ ping: 1 });
      logger.info("Pinged MongoDB deployment successfully.".green);
    } finally {
      await client.close();
    }

    await mongoose.connect(uri);

    // Fix email index - drop old unique index to allow sparse unique index
    // This handles the E11000 duplicate key error for email: null
    try {
      const userCollection = mongoose.connection.collection("users");
      const indexes = await userCollection.indexes();
      const emailIndex = indexes.find((i) => i.name === "email_1");
      if (emailIndex && !emailIndex.sparse) {
        logger.info("🔄 Rebuilding email index (sparse unique)...");
        await userCollection.dropIndex("email_1");
        logger.info("✅ Old email index dropped");
      }
    } catch (err: any) {
      // Index might not exist, continue
      if (!err.message.includes("index not found")) {
        logger.warn(`⚠️ Index cleanup warning: ${err.message}`);
      }
    }

    // Ensure new sparse unique index exists
    try {
      const userCollection = mongoose.connection.collection("users");
      await userCollection.createIndex({ email: 1 }, { unique: true, sparse: true });
      logger.info("✅ Sparse unique index created for email");
    } catch (err: any) {
      logger.warn(`⚠️ Could not create email index: ${err.message}`);
    }

    await createDefaultAdmin();

    figlet("Connected!", (err, data: any) => {
      if (err) {
        logger.warn("⚠️ Figlet rendering failed.");
        return;
      }
      logger.info(`\n${data.yellow}`);
      logger.info(`✅ MongoDB connected to ${dbName}`.green);
    });
  } catch (err: any) {
    logger.error(`❌ Database connection failed: ${err.message}`.red);
    throw err; // server.ts exits the process; the Vercel handler returns 503 and retries on the next request
  }
};

export default connectDB;
