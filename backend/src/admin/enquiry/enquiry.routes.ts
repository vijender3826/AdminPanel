import { Router } from "express";
import {
  createEnquiry,
  getAllEnquiries,
  getEnquiryById,
  updateEnquiryStatus,
  updateEnquiry,
  deleteEnquiry,
  getEnquiryStats,
} from "./enquiry.controller";

const router = Router();

/**
 * Public enquiry submission routes
 */
// POST /api/enquiry/create - Submit new enquiry
router.post("/create", createEnquiry);

/**
 * Admin enquiry management routes
 */
// GET /api/admin/enquiry/all - Get all enquiries with filters
// Query params: ?userType=brands&status=pending&page=1&limit=10
router.get("/all", getAllEnquiries);

// GET /api/admin/enquiry/stats - Get enquiry statistics
router.get("/stats", getEnquiryStats);

// GET /api/admin/enquiry/:id - Get single enquiry
router.get("/:id", getEnquiryById);

// PUT /api/admin/enquiry/:id - Update full enquiry
router.put("/:id", updateEnquiry);

// PATCH /api/admin/enquiry/:id/status - Update enquiry status
router.patch("/:id/status", updateEnquiryStatus);

// DELETE /api/admin/enquiry/:id - Delete enquiry
router.delete("/:id", deleteEnquiry);

export default router;
