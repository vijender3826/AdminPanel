import { Router } from "express";
import { ShoutoutController, acceptorApprove, creatorApprove } from "./shoutout.controller";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import { AdminRole } from "../../modals/admin.model";
import { anyUpload, s3UploaderMiddleware } from "../../middlewares/s3FileUploadMiddleware";

const router = Router();

// Razorpay webhook must stay public and must be registered before auth middleware
router.post("/payment/webhook", asyncHandler(ShoutoutController.handlePaymentWebhook));

// All routes require authentication
router.use(authenticateToken);

// ============================================
// PUBLIC/LISTING ROUTES (Any user)
// ============================================
// Public shoutouts all users types can see
router.get("/public", asyncHandler(ShoutoutController.getAllPublicShoutouts));
// specific users type shoutout like influencer shoutouts, videographer shoutouts
router.get("/available", asyncHandler(ShoutoutController.getAvailableGeneralShoutouts));
router.get("/pricing", asyncHandler(ShoutoutController.getPricingSettings));

// ============================================
// CREATOR ROUTES (Anyone can create shoutouts)
// ============================================
router.post("/", anyUpload(), s3UploaderMiddleware("shoutout"), asyncHandler(ShoutoutController.createShoutout));
router.get("/my-created", asyncHandler(ShoutoutController.getMyCreatedShoutouts));
router.put("/:id/approve", asyncHandler(ShoutoutController.approveWork));

// Celebrity shoutout approval endpoints
router.post("/assignments/:id/acceptor-approve", asyncHandler(acceptorApprove)); // acceptor approving their own work , saying that we've completed the work and read for the creator to approve 
router.post("/assignments/:id/creator-approve", asyncHandler(creatorApprove));   // creator approving the work submitted by the acceptor, saying that the work is good and ready for payment
router.put("/:id/request-revision", asyncHandler(ShoutoutController.requestRevision));
router.post("/:id/cancel", asyncHandler(ShoutoutController.cancelShoutout));

// ============================================
// ACCEPTOR ROUTES (Influencer/Videographer)
// ============================================
router.get("/acceptor/my-assignments", asyncHandler(ShoutoutController.getMyAssignedShoutouts));
router.put("/:id/accept", asyncHandler(ShoutoutController.accept));
router.put("/:id/reject", asyncHandler(ShoutoutController.reject));
router.put("/:id/submit-work", anyUpload(), s3UploaderMiddleware("shoutout"), asyncHandler(ShoutoutController.submitWork));

// ============================================
// GENERAL SHOUTOUT ROUTES (Applications)
// ============================================
// User applies for general shoutout
router.post("/:id/apply", asyncHandler(ShoutoutController.applyForShoutout));

// Creator manages applications
router.get("/:id/applications", asyncHandler(ShoutoutController.getShoutoutApplications));
router.put("/application/:applicationId/accept", asyncHandler(ShoutoutController.acceptApplication));
router.put("/application/:applicationId/reject", asyncHandler(ShoutoutController.rejectApplication));

// Applicant submits video for application
router.put("/application/:applicationId/submit-video", anyUpload(), s3UploaderMiddleware("shoutout"), asyncHandler(ShoutoutController.submitApplicationVideo));

// Creator reviews application work
router.put("/application/:applicationId/approve", asyncHandler(ShoutoutController.approveApplicationWork));
router.put("/application/:applicationId/request-revision", asyncHandler(ShoutoutController.requestApplicationRevision));

// Get my applications (creator and applicant)
router.get("/applicant/my-applications", asyncHandler(ShoutoutController.getMyApplications));
router.get("/applicant/applied-list", asyncHandler(ShoutoutController.getMyAppliedApplications));

// ============================================
// PAYMENT ROUTES (Legacy)
// ============================================
router.post("/payment/order", asyncHandler(ShoutoutController.createPaymentOrder));
router.post("/payment/verify", asyncHandler(ShoutoutController.verifyPayment));

// ============================================
// ADMIN ROUTES (Most specific routes first!)
// ============================================
const adminAuth = authorize(AdminRole.ADMIN, AdminRole.SUB_ADMIN, AdminRole.SUPER_ADMIN, AdminRole.SUPPORT_ADMIN);

// List all (supports ?status=pending, ?status=completed, etc.)
router.get("/admin/all", adminAuth, asyncHandler(ShoutoutController.adminList));

// CRUD by ID (more generic - after specific routes!)
router.get("/admin/:id", adminAuth, asyncHandler(ShoutoutController.adminGetById));
router.put("/admin/:id", adminAuth, asyncHandler(ShoutoutController.adminUpdateById));
router.delete("/admin/:id", adminAuth, asyncHandler(ShoutoutController.adminDeleteById));

// Actions
router.put("/admin/:id/cancel", adminAuth, asyncHandler(ShoutoutController.adminCancel));
router.post("/admin/:id/refund", adminAuth, asyncHandler(ShoutoutController.adminRefund));

// ============================================
// GENERIC ROUTES (Must be last!)
// ============================================
router.get("/:id", asyncHandler(ShoutoutController.getById));

export default router;
