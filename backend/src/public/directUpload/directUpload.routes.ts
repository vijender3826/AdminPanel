import { Router, Request, Response, NextFunction } from "express";
import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken } from "../../middlewares/authMiddleware";
import {
  completeDirectUpload,
  createDirectUpload,
  isDirectUploadAvailable,
} from "../../config/s3Uploader";

/**
 * Direct-to-storage uploads (used by the app for videos / large files).
 *   POST /api/uploads/direct           { fileName, folder }  -> { available, uploadUrl, method, headers, key }
 *   POST /api/uploads/direct/complete  { key }               -> { url, size, contentType }
 */
const router = Router();
router.use(authenticateToken);

router.post(
  "/direct",
  asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const fileName = String(req.body?.fileName || "").trim();
    const folder = String(req.body?.folder || "").trim();
    if (!fileName || !folder) {
      return res.status(400).json(new ApiError(400, "fileName and folder are required"));
    }
    if (!isDirectUploadAvailable()) {
      return res
        .status(200)
        .json(new ApiResponse(200, { available: false }, "Direct upload not available"));
    }
    try {
      const result = await createDirectUpload(fileName, folder);
      return res
        .status(200)
        .json(new ApiResponse(200, { available: true, ...result }, "Upload URL created"));
    } catch (error: any) {
      return res.status(400).json(new ApiError(400, error?.message || "Could not create upload URL"));
    }
  }),
);

router.post(
  "/direct/complete",
  asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
    const key = String(req.body?.key || "").trim();
    try {
      const result = await completeDirectUpload(key);
      return res.status(200).json(new ApiResponse(200, result, "Upload completed"));
    } catch (error: any) {
      return res.status(400).json(new ApiError(400, error?.message || "Could not complete upload"));
    }
  }),
);

export default router;
