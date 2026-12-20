import path from "path";
import fs from "fs/promises";
import { v4 as uuid } from "uuid";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  PutObjectCommandInput,
} from "@aws-sdk/client-s3";
import admin from "firebase-admin";
import { config } from "../config/config";
import { loadServiceAccount } from "./serviceAccount";

/**
 * Firebase Storage bucket (STORAGE_PROVIDER=firebase). Uses its own named firebase-admin app,
 * because the bucket lives in a different Firebase project than the FCM (push) default app.
 * Returns null (=> local uploads) when the bucket or service-account file is not configured.
 */
const firebaseBucket = (() => {
  const { provider, firebase } = config.storage;
  if (provider !== "firebase") return null;
  try {
    const serviceAccount = loadServiceAccount({
      base64: firebase.serviceAccountBase64,
      filePath: firebase.serviceAccountPath,
    });
    if (!firebase.bucket || !serviceAccount) {
      console.log(
        "⚠️ STORAGE_PROVIDER=firebase but bucket/service account missing -> uploads stored locally"
      );
      return null;
    }
    const APP_NAME = "storage";
    const app =
      admin.apps.find((a) => a?.name === APP_NAME) ||
      admin.initializeApp(
        {
          credential: admin.credential.cert(serviceAccount),
          storageBucket: firebase.bucket,
        },
        APP_NAME
      );
    console.log(`✅ Firebase Storage enabled -> ${firebase.bucket}`);
    return app.storage().bucket();
  } catch (error: any) {
    console.log("❌ Firebase Storage init failed -> uploads stored locally:", error?.message || error);
    return null;
  }
})();

const firebasePublicUrl = (bucketName: string, key: string) =>
  `https://storage.googleapis.com/${bucketName}/${key.split("/").map(encodeURIComponent).join("/")}`;

/** Accepts a storage key, a full Firebase/GCS URL, or the part after ".com/" (legacy callers). */
const firebaseKeyFrom = (keyOrUrl: string) => {
  let s = keyOrUrl.split("?")[0];
  const marker = s.match(/\/o\/(.+)$/); // firebasestorage.googleapis.com/v0/b/<bucket>/o/<key>
  if (marker) return decodeURIComponent(marker[1]);
  const bucketName = firebaseBucket?.name || "";
  const idx = bucketName ? s.indexOf(`${bucketName}/`) : -1;
  if (idx >= 0) s = s.slice(idx + bucketName.length + 1);
  return decodeURIComponent(s.replace(/^\/+/, ""));
};

const uploadToFirebase = async (
  fileBuffer: Buffer,
  folder: string,
  ext: string,
  contentType: string,
  opts?: { cacheControl?: string; contentDisposition?: string; metadata?: Record<string, string> }
) => {
  const bucket = firebaseBucket!;
  const key = `collabskool/${folder}/${uuid()}${ext}`;
  const file = bucket.file(key);
  const downloadToken = uuid();
  try {
    await file.save(fileBuffer, {
      resumable: false,
      contentType,
      metadata: {
        cacheControl: opts?.cacheControl ?? "public, max-age=31536000",
        contentDisposition: opts?.contentDisposition ?? "inline",
        metadata: { ...(opts?.metadata || {}), firebaseStorageDownloadTokens: downloadToken },
      },
    });
  } catch (error: any) {
    console.error("❌ Firebase Storage upload failed:", error?.message || error);
    throw new Error(`Firebase Storage upload failed: ${error?.message || "Unknown error"}`);
  }

  try {
    // Same approach as the OyeCam backend: public object + plain GCS URL
    await file.makePublic();
    return firebasePublicUrl(bucket.name, key);
  } catch {
    // Bucket with uniform access (no per-object ACLs) -> Firebase download-token URL
    return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(key)}?alt=media&token=${downloadToken}`;
  }
};

const s3 =
  config.s3.enabled && config.s3.accessKeyId
    ? new S3Client({
        // For MinIO, use a default region if not provided or invalid
        region: config.s3.region || "us-east-1",
        credentials: {
          accessKeyId: config.s3.accessKeyId,
          secretAccessKey: config.s3.secretAccessKey,
        },
        ...(config.s3.baseUrl
          ? {
              endpoint: config.s3.baseUrl,
              forcePathStyle: true,
              // For MinIO/Self-hosted, may need to disable SSL verification
              tls: true, // Change to false if SSL issues occur
            }
          : {}),
      })
    : null;

const uploadLocally = async (fileBuffer: Buffer, originalname: string, folder: string) => {
  const ext = (path.extname(originalname) || ".bin").toLowerCase();
  const fileName = `${uuid()}${ext}`;
  const uploadsDir = path.resolve(process.cwd(), "src", "public", "uploads", folder);
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, fileName), fileBuffer);
  const relative = `/uploads/${folder}/${fileName}`;
  // Absolute URL (APP_BASE_URL = this API's public origin): a bare "/uploads/..." path cannot be shown by the
  // mobile app, and on the admin domain it only works through the admin's /uploads proxy.
  const base = String(config.baseUrl || "").replace(/\/$/, "");
  if (!base) console.warn("⚠️ APP_BASE_URL is not set -> local upload saved with a relative URL:", relative);
  return base ? `${base}${relative}` : relative;
};

export const uploadToS3 = async (
  fileBuffer: Buffer,
  originalname: string,
  folder: string,
  opts?: {
    cacheControl?: string;
    contentDisposition?: string;
    acl?: "private" | "public-read";
    metadata?: Record<string, string>;
  }
): Promise<string> => {
  const ext = (path.extname(originalname) || ".bin").toLowerCase();

  if (firebaseBucket) {
    const url = await uploadToFirebase(fileBuffer, folder, ext, getContentType(ext), opts);
    if (config.env !== "production") console.log(`✅ Uploaded to Firebase Storage -> ${url}`);
    return url;
  }

  if (!config.s3.enabled || !s3) {
    return uploadLocally(fileBuffer, originalname, folder);
  }

  const contentType = getContentType(ext);
  const key = `${folder}/${uuid()}${ext}`;
  const params: PutObjectCommandInput = {
    Key: key,
    Body: fileBuffer,
    Bucket: config.s3.bucket,
    ContentType: contentType,
    ContentDisposition: opts?.contentDisposition ?? "inline",
    CacheControl: opts?.cacheControl ?? "public, max-age=31536000",
  };

  try {
    const command = new PutObjectCommand(params);
    const url = buildPublicUrl(key);
    await s3.send(command);

    if (config.env !== "production")
      console.log(`✅ Uploaded to S3 -> ${url}`);
    return url;
  } catch (error: any) {
    console.error("❌ S3 upload failed:", {
      code: error?.code,
      message: error?.message,
      statusCode: error?.$metadata?.httpStatusCode,
      details: error?.toString(),
    });
    // DO NOT fall back to local storage - fail loudly so user knows about S3 issues
    throw new Error(
      `S3 upload failed: ${error?.message || "Unknown error"}. Check S3 credentials and bucket configuration.`
    );
  }
};

export const deleteFromS3 = async (key: string): Promise<void> => {
  if (firebaseBucket) {
    const objectKey = firebaseKeyFrom(key);
    // The bucket is shared with other apps (OyeCam): only ever delete our own objects.
    if (!objectKey || !objectKey.startsWith("collabskool/")) return;
    try {
      await firebaseBucket.file(objectKey).delete({ ignoreNotFound: true });
      if (config.env !== "production") console.log(`🗑️ Deleted from Firebase Storage -> ${objectKey}`);
    } catch (error: any) {
      console.log("🛑 Firebase Storage delete failed:", error?.message || error);
      throw new Error("Failed to delete file from storage.");
    }
    return;
  }

  if (!config.s3.enabled || !s3) {
    return;
  }

  try {
    const command = new DeleteObjectCommand({
      Key: key,
      Bucket: config.s3.bucket,
    });
    await s3.send(command);

    if (config.env !== "production")
      console.log(`🗑️ Deleted from S3 -> ${key}`);
  } catch (error: any) {
    console.log("🛑 S3 delete failed:", {
      message: error?.message,
      code: error?.code,
      statusCode: error?.$metadata?.httpStatusCode,
    });
    throw new Error("Failed to delete file from S3.");
  }
};

const getContentType = (ext: string): string => {
  const map: Record<string, string> = {
    ".png": "image/png",
    ".gif": "image/gif",
    ".mp4": "video/mp4",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webm": "video/webm",
    ".pdf": "application/pdf",
    ".mov": "video/quicktime",
    ".avi": "video/x-msvideo",
    ".doc": "application/msword",
    ".docx":
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };
  return map[ext] || "application/octet-stream";
};

const buildPublicUrl = (key: string) => {
  if (config.s3.baseUrl) {
    return `${stripTrailingSlash(config.s3.baseUrl)}/${config.s3.bucket}/${key}`;
  }
  return `https://${config.s3.bucket}.s3.${config.s3.region}.amazonaws.com/${key}`;
};

const stripTrailingSlash = (s: string) => s.replace(/\/+$/, "");

/* ------------------------------------------------------------------
 * Direct (client -> storage) uploads.
 * Vercel functions reject request bodies over ~4.5 MB, so large files (videos) can't go
 * through multer there. The app asks for a signed PUT URL, uploads straight to Firebase
 * Storage, then calls completeDirectUpload() and sends the returned URL to the normal API.
 * Only available with STORAGE_PROVIDER=firebase; callers fall back to multipart otherwise.
 * ------------------------------------------------------------------ */

const DIRECT_UPLOAD_FOLDERS = [
  "influencer/portfolio",
  "videographer/portfolio",
  "profile",
  "chat",
  "campaign",
  "shoutout",
];

export const isDirectUploadAvailable = () => !!firebaseBucket;

export const createDirectUpload = async (originalname: string, folder: string) => {
  if (!firebaseBucket) return null;
  if (!DIRECT_UPLOAD_FOLDERS.includes(folder)) {
    throw new Error(`Folder not allowed for direct upload: ${folder}`);
  }
  const ext = (path.extname(originalname || "") || ".bin").toLowerCase();
  const contentType = getContentType(ext);
  const key = `collabskool/${folder}/${uuid()}${ext}`;
  const [uploadUrl] = await firebaseBucket.file(key).getSignedUrl({
    version: "v4",
    action: "write",
    expires: Date.now() + 30 * 60 * 1000,
    contentType,
  });
  return { uploadUrl, method: "PUT", headers: { "Content-Type": contentType }, key, contentType };
};

/** Makes a directly uploaded object readable and returns its public URL. */
export const completeDirectUpload = async (key: string) => {
  if (!firebaseBucket) throw new Error("Direct upload is not available");
  if (!key || !key.startsWith("collabskool/") || key.includes("..")) {
    throw new Error("Invalid upload key");
  }
  const file = firebaseBucket.file(key);
  const [exists] = await file.exists();
  if (!exists) throw new Error("Uploaded file not found");
  const downloadToken = uuid();
  await file.setMetadata({
    cacheControl: "public, max-age=31536000",
    contentDisposition: "inline",
    metadata: { firebaseStorageDownloadTokens: downloadToken },
  });
  const [meta] = await file.getMetadata();
  try {
    await file.makePublic();
    return { url: firebasePublicUrl(firebaseBucket.name, key), size: Number(meta.size || 0), contentType: meta.contentType };
  } catch {
    return {
      url: `https://firebasestorage.googleapis.com/v0/b/${firebaseBucket.name}/o/${encodeURIComponent(key)}?alt=media&token=${downloadToken}`,
      size: Number(meta.size || 0),
      contentType: meta.contentType,
    };
  }
};
