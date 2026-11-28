import express from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { PublicCampaignController } from "./campaign.controller";
import { authenticateToken } from "../../middlewares/authMiddleware";
import {
  anyUpload,
  s3UploaderMiddleware,
} from "../../middlewares/s3FileUploadMiddleware";
import { acceptorApprove, creatorApprove } from "./assignment.controller";

const router = express.Router();

// ==================== PUBLIC ROUTES ====================
// Razorpay webhook must stay public and must be registered before auth middleware
router.post(
  "/payment/webhook",
  asyncHandler(PublicCampaignController.handlePaymentWebhook),
);

// All public campaigns (no auth required)
router.get("/", asyncHandler(PublicCampaignController.listPublic));

// router.get(
//   "/status/:status",
//   asyncHandler(PublicCampaignController.listPublic)
// );

// ==================== PROTECTED ROUTES ====================
router.use(authenticateToken);

// -------- PRICING --------
router.get(
  "/pricing",
  asyncHandler(PublicCampaignController.getCampaignPricingSettings),
);

// -------- PAYMENT --------
router.post(
  "/payment/order",
  asyncHandler(PublicCampaignController.createPaymentOrder),
);
router.post(
  "/payment/verify",
  asyncHandler(PublicCampaignController.verifyPayment),
);

// -------- CAMPAIGN MANAGEMENT (Unified CRUD) --------
// Create campaign - accepts any form fields and files from Flutter app
router.post(
  "/",
  anyUpload(),
  s3UploaderMiddleware("campaign/documents"),
  asyncHandler(PublicCampaignController.create),
);

// -------- SPECIFIC ROUTES (must come BEFORE generic /:id) --------
// List my campaigns (filtered by creator)
router.get("/my-campaigns", asyncHandler(PublicCampaignController.list));

// List all applications for MY campaigns (as creator)
router.get(
  "/my-campaigns/applications",
  asyncHandler(PublicCampaignController.listApplicationsForMyCampaigns),
);

// -------- ASSIGNMENTS (specific /assignments prefix) --------
// List all assignments across all campaigns (admin use)
router.get(
  "/assignments/all",
  asyncHandler(PublicCampaignController.listAllAssignments),
);

// List my assignments (as acceptor/applicant)
router.get(
  "/assignments/mine",
  asyncHandler(PublicCampaignController.listMyAssignments),
);

// Accept invitation (acceptor accepts)
router.post(
  "/assignments/:assignmentId/accept",
  asyncHandler(PublicCampaignController.acceptInvitation),
);

// Reject invitation (acceptor rejects)
router.post(
  "/assignments/:assignmentId/reject",
  asyncHandler(PublicCampaignController.rejectInvitation),
);

// Get specific assignment
router.get(
  "/assignments/:assignmentId",
  asyncHandler(PublicCampaignController.getMyAssignment),
);

// Submit deliverables
// router.post(
//   "/assignments/:assignmentId/submit",
//   asyncHandler(PublicCampaignController.submitDeliverables)
// );

// View assignment submission (creator views deliverables before reviewing)
router.get(
  "/assignments/:assignmentId/review",
  asyncHandler(PublicCampaignController.viewAssignmentForReview),
);

// Review assignment submission (creator approves/rejects)
router.post(
  "/assignments/:assignmentId/review",
  asyncHandler(PublicCampaignController.reviewAssignment),
);

// Barter shipping
// router.post(
//   "/assignments/:assignmentId/shipment",
//   asyncHandler(PublicCampaignController.createBarterShipment)
// );

// router.put(
//   "/shipments/:shippingId/status",
//   asyncHandler(PublicCampaignController.updateShippingStatus)
// );

// Affiliate commission
router.post(
  "/assignments/:assignmentId/affiliate-code",
  asyncHandler(PublicCampaignController.generateAffiliateCode),
);

// Track affiliate conversion
router.post(
  "/affiliate-code/track-conversion",
  asyncHandler(PublicCampaignController.trackAffiliateConversion),
);

// -------- CAMPAIGN SPECIFIC ROUTES (/:campaignId/...) --------
// List applications for a specific campaign (as creator) (this is also a assigment)
router.get(
  "/:campaignId/applications",
  asyncHandler(PublicCampaignController.getApplicationsForCampaign),
);

// Update campaign status (admin or allowed creator flow)
router.put(
  "/:id/status",
  anyUpload(),
  s3UploaderMiddleware("campaign/documents"),
  asyncHandler(PublicCampaignController.update),
);

// Invite someone to campaign (creator sends invitation)
router.post(
  "/:campaignId/invite",
  asyncHandler(PublicCampaignController.invite),
);

// Apply to campaign (acceptor applies directly)
// Check: applicant's influencer/videographer profile must be approved (checked in controller)
router.post("/:campaignId/apply", asyncHandler(PublicCampaignController.apply));

// Acceptor approval endpoint
router.post(
  "/assignments/:assignmentId/acceptor-approve",
  asyncHandler(acceptorApprove),
);

// Creator approval endpoint
router.post(
  "/assignments/:assignmentId/creator-approve",
  asyncHandler(creatorApprove),
);

// -------- GENERIC CAMPAIGN ROUTES (/:id - LEAST SPECIFIC, comes last) --------
// Get specific campaign
router.get("/:id", asyncHandler(PublicCampaignController.getById));

// Update campaign (only by creator or admin) - accepts any form fields and files
router.put(
  "/:id",
  anyUpload(),
  s3UploaderMiddleware("campaign/documents"),
  asyncHandler(PublicCampaignController.update),
);

// Delete campaign (only by creator or admin)
router.delete("/:id", asyncHandler(PublicCampaignController.delete));

// Cancel campaign (only by creator if pending status)
router.post(
  "/:id/cancel",
  asyncHandler(PublicCampaignController.cancelCampaign),
);

export default router;
