import admin from "firebase-admin";
import { config } from "../config/config";
import { loadServiceAccount } from "../config/serviceAccount";

/**
 * Initialize Firebase Admin SDK for sending push notifications
 * with robust error handling and environment-aware logging.
 */
function initializeFirebaseAdmin() {
  // Check the DEFAULT app only: a named "storage" app (Firebase Storage, other project) may already exist.
  if (admin.apps.some((a) => a?.name === "[DEFAULT]")) {
    if (process.env.NODE_ENV !== "production") {
      console.log("ℹ️ Firebase Admin already initialized");
    }
    return admin;
  }

  try {
    const { serviceAccountBase64, serviceAccountPath } = config.notification.firebase;
    const serviceAccount = loadServiceAccount({
      base64: serviceAccountBase64,
      filePath: serviceAccountPath,
    });

    if (!serviceAccount) {
      throw new Error(
        "Firebase service account not configured (set FIREBASE_SERVICE_ACCOUNT or FIREBASE_SERVICE_ACCOUNT_BASE64)"
      );
    }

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
