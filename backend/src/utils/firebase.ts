import path from "path";
import admin from "firebase-admin";
import { readFileSync, existsSync } from "fs";

/**
 * Initialize Firebase Admin SDK for sending push notifications
 * with robust error handling and environment-aware logging.
 */
function initializeFirebaseAdmin() {
  if (admin.apps.length > 0) {
    if (process.env.NODE_ENV !== "production") {
      console.log("ℹ️ Firebase Admin already initialized");
    }
    return admin;
  }

  try {
    const serviceAccountPath = path.resolve(
      __dirname,
      "../config/firebase-service-account.json"
    );

    if (!existsSync(serviceAccountPath)) {
      throw new Error(
        `Firebase service account file not found at ${serviceAccountPath}`
      );
    }

    const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, "utf-8"));

    if (!serviceAccount?.project_id) {
      throw new Error(
        "Service account missing project_id. Please update the credentials file."
      );
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      // optional: configure default databaseURL if using Realtime Database
      // databaseURL: process.env.FIREBASE_DATABASE_URL,
    });

    if (process.env.NODE_ENV !== "production") {
      console.log("✅ Firebase Admin initialized successfully");
    }
  } catch (error: any) {
    console.log(
      "❌ Firebase Admin initialization failed:",
      error.message || error
    );
    // Optional: stop app if notifications are critical
    // process.exit(1);
  }

  return admin;
}

const firebaseAdmin = initializeFirebaseAdmin();
export default firebaseAdmin;
