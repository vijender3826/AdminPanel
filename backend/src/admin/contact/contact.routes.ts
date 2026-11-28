import { Router } from "express";
import {
  createContact,
  getAllContacts,
  getContactById,
  updateContactStatus,
  deleteContact,
  getContactStats,
} from "./contact.controller";

const router = Router();

/**
 * Public contact submission route
 */
// POST /api/contact/create - Submit new contact message
router.post("/create", createContact);

/**
 * Admin contact management routes
 */
// GET /api/admin/contact/all - Get all contacts with filters
// Query params: ?status=pending&page=1&limit=10
router.get("/all", getAllContacts);

// GET /api/admin/contact/stats - Get contact statistics
router.get("/stats", getContactStats);

// GET /api/admin/contact/:id - Get single contact
router.get("/:id", getContactById);

// PUT /api/admin/contact/:id/status - Update contact status
router.put("/:id/status", updateContactStatus);

// DELETE /api/admin/contact/:id - Delete contact
router.delete("/:id", deleteContact);

export default router;
