import { Router } from "express";
import mongoose, { Schema } from "mongoose";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";
import Admin, { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { parseCreatorLeads } from "./parse";

const creatorLeadSchema = new Schema({
  _id: { type: String, required: true },
  username: { type: String, required: true },
  fullName: String, profileUrl: String, sourceUrl: String,
  profileImageUrl: String, profileImageSourceUrl: String,
  niche: String, city: String, state: String, followersReported: String,
  status: { type: String, enum: ["unverified"], default: "unverified" },
}, { timestamps: true });

const CreatorLead = mongoose.model("PrivateCreatorLead", creatorLeadSchema, "private_creator_leads");
const router = Router();
router.use(authenticateToken, authorize(AdminRole.ADMIN));
router.use(asyncHandler(async (req, res, next) => {
  const actor = (req as typeof req & { user?: { _id: string } }).user;
  const activeAdmin = actor && mongoose.isValidObjectId(actor._id) && await Admin.exists({
    _id: actor._id, status: true, roleKey: { $in: [AdminRole.ADMIN, AdminRole.SUPER_ADMIN] },
  });
  if (!activeAdmin) { res.status(403).json({ message: "Active administrator required." }); return; }
  res.set("Cache-Control", "private, no-store");
  next();
}));

router.get("/", asyncHandler(async (req, res) => {
  const page = Math.min(10000, Math.max(1, parseInt(String(req.query.page), 10) || 1));
  const limit = 50;
  const [records, total] = await Promise.all([
    CreatorLead.find().sort({ niche: 1, username: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    CreatorLead.countDocuments(),
  ]);
  res.json({ records, page, limit, total });
}));

router.post("/import", asyncHandler(async (req, res) => {
  let batch: ReturnType<typeof parseCreatorLeads>;
  try { batch = parseCreatorLeads(req.body?.csv); }
  catch (error) { res.status(400).json({ message: (error as Error).message }); return; }
  const result = await CreatorLead.bulkWrite(batch.records.map((record) => ({
    updateOne: {
      filter: { _id: record.username },
      update: { $set: record },
      upsert: true,
    },
  })));
  res.json({ inserted: result.upsertedCount, matched: result.matchedCount, duplicates: batch.duplicates });
}));

export default router;

