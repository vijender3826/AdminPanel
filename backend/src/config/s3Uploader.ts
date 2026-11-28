import path from "path";
import fs from "fs/promises";
import { v4 as uuid } from "uuid";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  PutObjectCommandInput,
} from "@aws-sdk/client-s3";
import { config } from "../config/config";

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
  return `/uploads/${folder}/${fileName}`;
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
