import crypto from "crypto";
import Razorpay from "razorpay";
import { PlatformPricingSettingsService } from "../services/platformPricingSettings.service";
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || "";
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "";
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "";

const isConfigured = () => Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);

export class RazorpayService {
  private static getClient() {
    if (!isConfigured()) return null;
    return new Razorpay({
      key_id: RAZORPAY_KEY_ID,
      key_secret: RAZORPAY_KEY_SECRET,
    });
  }

  /**
   * Calculate payment breakdown
   */
  static calculatePaymentBreakdown(finalBidAmount: number) {
    const breakdown =
      PlatformPricingSettingsService.calculateShoutoutBreakdown(finalBidAmount);

    return {
      finalBidAmount,
      totalAmount: breakdown.totalAmount,
      platformFee: breakdown.platformFee,
      gstPercentage: breakdown.gstPercentage,
      gstAmount: breakdown.gstAmount,
      sellerPayout: breakdown.sellerPayout,
    };
  }

  /**
   * Create Razorpay order
   */
  static async createOrder(
    amount: number,
    transactionId: string,
    userDetails: any
  ) {
    if (!isConfigured()) {
      return {
        success: false,
        message: "Razorpay credentials not configured",
      };
    }

    try {
      // Generate a short receipt ID (max 40 chars)
      // Format: sub_[10-char-unique-id]
      const shortReceipt = `sub_${Date.now().toString().slice(-10)}`;
      
      const options = {
        amount: Math.round(amount * 100), // Convert to paise
        currency: "INR",
        receipt: shortReceipt, // Must be under 40 characters
        notes: {
          transactionId, // Store full ID in notes for reference
          userId: userDetails.userId,
          userName: userDetails.userName,
        },
      };

      const client = this.getClient();
      const order: any = await client?.orders.create(options);

      return {
        success: true,
        data: {
          orderId: order.id,
          keyId: RAZORPAY_KEY_ID,
          currency: order.currency,
          amount: order.amount / 100,
        },
      };
    } catch (error: any) {
      console.log("Razorpay order creation failed:", error);
      return {
        success: false,
        message: error.message || "Failed to create order",
      };
    }
  }

  /**
   * Verify Razorpay payment signature
   */
  static verifyPaymentSignature(
    orderId: string,
    paymentId: string,
    signature: string
  ): boolean {
    if (!isConfigured()) return false;
    try {
      const text = `${orderId}|${paymentId}`;
      const generatedSignature = crypto
        .createHmac("sha256", RAZORPAY_KEY_SECRET)
        .update(text)
        .digest("hex");

      return generatedSignature === signature;
    } catch (error) {
      console.log("Signature verification failed:", error);
      return false;
    }
  }

  /**
   * Verify Razorpay webhook signature using the raw request body
   */
  static verifyWebhookSignature(
    rawBody: string,
    signature: string
  ): boolean {
    if (!RAZORPAY_WEBHOOK_SECRET) return false;
    try {
      const generatedSignature = crypto
        .createHmac("sha256", RAZORPAY_WEBHOOK_SECRET)
        .update(rawBody)
        .digest("hex");

      return generatedSignature === signature;
    } catch (error) {
      console.log("Webhook signature verification failed:", error);
      return false;
    }
  }

  /**
   * Fetch payment details from Razorpay
   */
  static async getPaymentDetails(paymentId: string) {
    if (!isConfigured()) {
      return { success: false, message: "Razorpay credentials not configured" };
    }
    try {
      const client = this.getClient();
      const payment = await client?.payments.fetch(paymentId);
      return {
        success: true,
        data: payment,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || "Failed to fetch payment details",
      };
    }
  }

  /**
   * Create transfer to seller (split payment)
   */
  static async transferToSeller(
    paymentId: string,
    sellerAccountId: string,
    amount: number
  ) {
    if (!isConfigured()) {
      return { success: false, message: "Razorpay credentials not configured" };
    }
    try {
      const client = this.getClient();
      const transfer = await client?.payments.transfer(paymentId, {
        transfers: [
          {
            account: sellerAccountId,
            amount: Math.round(amount * 100),
            currency: "INR",
          },
        ],
      });

      return {
        success: true,
        data: transfer,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || "Failed to transfer to seller",
      };
    }
  }
}
