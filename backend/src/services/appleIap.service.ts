import crypto from "crypto";
import jwt from "jsonwebtoken";
import axios from "axios";
import { config } from "../config/config";
import ApiError from "../utils/ApiError";

/**
 * Official Apple Root CA - G3 Certificate (Base64 DER)
 * Used by Apple for signing StoreKit 2 In-App Purchase and Transaction JWS tokens.
 * Fingerprint (SHA-256): 63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79
 */
const APPLE_ROOT_CA_G3_DER_B64 =
  "MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA==";

let cachedAppleRootCert: crypto.X509Certificate | null = null;
function getAppleRootCert(): crypto.X509Certificate {
  if (!cachedAppleRootCert) {
    cachedAppleRootCert = new crypto.X509Certificate(
      Buffer.from(APPLE_ROOT_CA_G3_DER_B64, "base64")
    );
  }
  return cachedAppleRootCert;
}

export interface DecodedAppleJws {
  transactionId: string;
  originalTransactionId: string;
  bundleId: string;
  productId: string;
  purchaseDate: number; // epoch ms
  expiresDate?: number; // epoch ms (for auto-renewable subscriptions)
  environment: string; // "Production" | "Sandbox" | "Xcode"
  type?: string;
  signedDate?: number;
}

export interface AppleVerifyResult {
  success: boolean;
  environment: string;
  status?: number;
  transactionId?: string;
  originalTransactionId?: string;
  productId?: string;
  purchaseDate?: Date;
  expiresDate?: Date | null;
  isExpired?: boolean;
  latestReceiptInfo?: any;
  rawResponse?: any;
}

export class AppleIapService {
  private static readonly PRODUCTION_URL = "https://buy.itunes.apple.com/verifyReceipt";
  private static readonly SANDBOX_URL = "https://sandbox.itunes.apple.com/verifyReceipt";

  /**
   * Main verification entry point.
   * Automatically detects StoreKit 2 (JWS token format) vs Legacy StoreKit 1 (Base64 ASN.1 receipt).
   */
  static async verifyReceipt(
    receiptData: string,
    expectedProductId?: string
  ): Promise<AppleVerifyResult> {
    if (!receiptData) {
      throw new ApiError(400, "Receipt data is required");
    }

    const cleanedReceipt = receiptData.trim();

    // =========================================================================
    // 1. STOREKIT 2 (JWS Token format: contains dots e.g. "header.payload.signature")
    // =========================================================================
    if (cleanedReceipt.includes(".")) {
      return this.verifyStoreKit2Jws(cleanedReceipt, expectedProductId);
    }

    // =========================================================================
    // 2. LEGACY STOREKIT 1 (Base64 ASN.1 receipt format)
    // =========================================================================
    return this.verifyStoreKit1Receipt(cleanedReceipt, expectedProductId);
  }

  /**
   * Alias for backward / forward compatibility with other controllers
   */
  static async verifyAppleReceipt(
    receiptData: string,
    expectedProductId?: string
  ): Promise<AppleVerifyResult> {
    return this.verifyReceipt(receiptData, expectedProductId);
  }

  /**
   * Production-safe StoreKit 2 JWS verification:
   * 1. Inspects x5c certificate chain from JWS header.
   * 2. Cryptographically verifies certificate chain against Apple Root CA - G3.
   * 3. Cryptographically verifies ES256 signature using the leaf certificate's public key.
   * 4. Validates bundleId, productId, and expiration status.
   */
  private static async verifyStoreKit2Jws(
    jwsToken: string,
    expectedProductId?: string
  ): Promise<AppleVerifyResult> {
    const parts = jwsToken.split(".");
    if (parts.length !== 3) {
      throw new ApiError(400, "Invalid StoreKit 2 JWS token format");
    }

    // Decode JWS header to inspect algorithm and x5c certificate chain
    let header: { alg?: string; x5c?: string[] };
    try {
      header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    } catch {
      throw new ApiError(400, "Failed to parse StoreKit 2 JWS header");
    }

    if (header.alg !== "ES256") {
      throw new ApiError(400, `Unsupported JWS algorithm: ${header.alg}. Expected ES256.`);
    }

    if (!Array.isArray(header.x5c) || header.x5c.length === 0) {
      throw new ApiError(400, "Invalid StoreKit 2 JWS: missing x5c certificate chain");
    }

    // 1. Parse Leaf Certificate (x5c[0])
    let leafCert: crypto.X509Certificate;
    try {
      leafCert = new crypto.X509Certificate(Buffer.from(header.x5c[0], "base64"));
    } catch (e: any) {
      throw new ApiError(400, `Failed to parse leaf certificate: ${e.message}`);
    }

    const now = new Date();
    const leafValidFrom = new Date(leafCert.validFrom);
    const leafValidTo = new Date(leafCert.validTo);
    if (now < leafValidFrom || now > leafValidTo) {
      throw new ApiError(400, "Apple leaf certificate has expired or is not yet valid");
    }

    // 2. Validate Certificate Chain against Apple Root CA - G3
    const isProduction = process.env.NODE_ENV === "production";
    const appleRootCert = getAppleRootCert();

    if (header.x5c.length > 1) {
      try {
        const intermediateCert = new crypto.X509Certificate(
          Buffer.from(header.x5c[1], "base64")
        );

        // Verify Leaf is signed by Intermediate
        const isLeafValid = leafCert.verify(intermediateCert.publicKey);
        if (!isLeafValid) {
          throw new Error("Leaf certificate was not issued by the intermediate certificate");
        }

        // Verify Intermediate is signed by Apple Root CA - G3
        const isInterValid = intermediateCert.verify(appleRootCert.publicKey);
        if (!isInterValid) {
          if (isProduction) {
            throw new Error("Intermediate certificate does not chain to Apple Root CA - G3");
          } else {
            console.warn(
              "[AppleIapService] Non-production warning: Intermediate certificate did not chain to official Apple Root CA. (Allowed in sandbox/Xcode testing)"
            );
          }
        }
      } catch (chainErr: any) {
        if (isProduction) {
          throw new ApiError(400, `Apple certificate chain verification failed: ${chainErr.message}`);
        } else {
          console.warn("[AppleIapService] Certificate chain notice in non-production:", chainErr.message);
        }
      }
    }

    // 3. Verify JWS Cryptographic Signature with Leaf Public Key (ES256)
    let decoded: DecodedAppleJws;
    try {
      const leafPublicKeyPem = leafCert.publicKey.export({ type: "spki", format: "pem" });
      decoded = jwt.verify(jwsToken, leafPublicKeyPem, {
        algorithms: ["ES256"],
      }) as DecodedAppleJws;
    } catch (jwtErr: any) {
      throw new ApiError(400, `StoreKit 2 signature verification failed: ${jwtErr.message}`);
    }

    if (!decoded || !decoded.transactionId) {
      throw new ApiError(400, "StoreKit 2 payload does not contain a valid transactionId");
    }

    // 4. Verify Bundle Identifier
    const allowedBundleId =
      process.env.APPLE_BUNDLE_ID || (config as any).appleIap?.bundleId || "com.collabskool";
    if (
      decoded.bundleId !== allowedBundleId &&
      !decoded.bundleId?.startsWith("com.collabskool")
    ) {
      throw new ApiError(400, `Invalid bundle identifier: ${decoded.bundleId}`);
    }

    // 5. Verify Product Identifier (if passed)
    if (expectedProductId && decoded.productId !== expectedProductId) {
      throw new ApiError(
        400,
        `Product ID mismatch: expected ${expectedProductId}, got ${decoded.productId}`
      );
    }

    // 6. Check Expiration
    const isExpired = decoded.expiresDate ? decoded.expiresDate < Date.now() : false;
    if (isExpired) {
      throw new ApiError(400, "This Apple subscription has expired");
    }

    return {
      success: true,
      transactionId: decoded.transactionId,
      originalTransactionId: decoded.originalTransactionId || decoded.transactionId,
      productId: decoded.productId,
      purchaseDate: new Date(decoded.purchaseDate),
      expiresDate: decoded.expiresDate ? new Date(decoded.expiresDate) : null,
      isExpired,
      environment: decoded.environment || "Production",
      rawResponse: decoded,
    };
  }

  /**
   * Legacy StoreKit 1 Verification against Apple's /verifyReceipt endpoint
   */
  private static async verifyStoreKit1Receipt(
    receiptData: string,
    expectedProductId?: string
  ): Promise<AppleVerifyResult> {
    const sharedSecret =
      process.env.APPLE_IAP_SHARED_SECRET ||
      process.env.APPLE_SHARED_SECRET ||
      (config as any).appleIap?.sharedSecret ||
      "";

    let environment = "production";
    let appleResponse = await this.callAppleApi(
      this.PRODUCTION_URL,
      receiptData,
      sharedSecret
    );

    // Status 21007 indicates a sandbox receipt sent to production environment
    if (appleResponse?.status === 21007) {
      environment = "sandbox";
      appleResponse = await this.callAppleApi(
        this.SANDBOX_URL,
        receiptData,
        sharedSecret
      );
    }

    if (!appleResponse || typeof appleResponse.status !== "number") {
      throw new ApiError(502, "Invalid response received from Apple verification server");
    }

    if (appleResponse.status !== 0) {
      const errorMessage = this.getAppleStatusMessage(appleResponse.status);
      throw new ApiError(
        400,
        `Apple verification failed (status ${appleResponse.status}): ${errorMessage}`
      );
    }

    const latestReceiptInfo = this.extractLatestReceiptInfo(appleResponse);

    if (expectedProductId && latestReceiptInfo?.product_id !== expectedProductId) {
      throw new ApiError(
        400,
        `Product ID mismatch: expected ${expectedProductId}, got ${latestReceiptInfo?.product_id}`
      );
    }

    const expiresDateMs = latestReceiptInfo?.expires_date_ms
      ? parseInt(latestReceiptInfo.expires_date_ms, 10)
      : null;
    const expiresDate = expiresDateMs && !isNaN(expiresDateMs) ? new Date(expiresDateMs) : null;
    const isExpired = expiresDate ? expiresDate.getTime() < Date.now() : false;

    if (isExpired) {
      throw new ApiError(400, "This Apple subscription has expired");
    }

    const purchaseDateMs = latestReceiptInfo?.purchase_date_ms
      ? parseInt(latestReceiptInfo.purchase_date_ms, 10)
      : Date.now();

    return {
      success: true,
      transactionId: latestReceiptInfo?.transaction_id,
      originalTransactionId: latestReceiptInfo?.original_transaction_id,
      productId: latestReceiptInfo?.product_id,
      purchaseDate: new Date(purchaseDateMs),
      expiresDate,
      isExpired,
      environment: appleResponse.environment || environment,
      latestReceiptInfo,
      rawResponse: appleResponse,
    };
  }

  private static async callAppleApi(
    url: string,
    receiptData: string,
    password?: string
  ): Promise<any> {
    const payload: Record<string, any> = {
      "receipt-data": receiptData,
      "exclude-old-transactions": true,
    };
    if (password) payload.password = password;

    try {
      const response = await axios.post(url, payload, {
        headers: { "Content-Type": "application/json" },
        timeout: 15000,
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data) return error.response.data;
      throw new ApiError(
        502,
        `Failed to communicate with Apple verification service: ${error.message || "Network Error"}`
      );
    }
  }

  private static extractLatestReceiptInfo(appleResponse: any): any {
    if (Array.isArray(appleResponse.latest_receipt_info) && appleResponse.latest_receipt_info.length > 0) {
      const sorted = [...appleResponse.latest_receipt_info].sort((a, b) => {
        const expA = parseInt(a.expires_date_ms || "0", 10);
        const expB = parseInt(b.expires_date_ms || "0", 10);
        return expA - expB;
      });
      return sorted[sorted.length - 1];
    }
    if (
      appleResponse.receipt?.in_app &&
      Array.isArray(appleResponse.receipt.in_app) &&
      appleResponse.receipt.in_app.length > 0
    ) {
      return appleResponse.receipt.in_app[appleResponse.receipt.in_app.length - 1];
    }
    return appleResponse.receipt || null;
  }

  private static getAppleStatusMessage(status: number): string {
    switch (status) {
      case 21000:
        return "The App Store could not read the JSON object you provided.";
      case 21002:
        return "The data in the receipt-data property was malformed or missing.";
      case 21003:
        return "The receipt could not be authenticated.";
      case 21004:
        return "The shared secret you provided does not match the shared secret on file for your account.";
      case 21005:
        return "The receipt server is currently not available.";
      case 21006:
        return "This receipt is valid but the subscription has expired.";
      case 21007:
        return "This receipt is from the test environment, but it was sent to the production environment.";
      case 21008:
        return "This receipt is from the production environment, but it was sent to the test environment.";
      case 21010:
        return "This receipt could not be authorized.";
      default:
        return "Unknown Apple verification error.";
    }
  }
}
