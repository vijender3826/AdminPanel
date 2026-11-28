import ApiError from "../../utils/ApiError";
import ApiResponse from "../../utils/ApiResponse";
import Educator from "../../modals/educator.model";
import mongoose from "mongoose";
import { Request, Response, NextFunction } from "express";
import { User, UserRole, UserStatus } from "../../modals/user.model";
import { CommonService } from "../../services/common.services";
import { AdminRole } from "../../modals/admin.model";
import { paginateModel } from "../../utils/helper";

const resolveUploadValue = (input: any): string | undefined => {
  if (input === undefined || input === null) return undefined;
  if (Array.isArray(input)) {
    if (input.length === 0) return undefined;
    const first = input[0];
    if (!first) return undefined;
    if (typeof first === "string") return first;
    if (typeof first === "object") {
      if ("url" in first) return (first as any).url ?? "";
      if ("location" in first) return (first as any).location ?? "";
      if ("path" in first) return (first as any).path ?? "";
    }
    return undefined;
  }
  if (typeof input === "object") {
    if ("url" in input) return (input as any).url ?? "";
    if ("location" in input) return (input as any).location ?? "";
    if ("path" in input) return (input as any).path ?? "";
  }
  if (typeof input === "string") return input.trim();
  return undefined;
};

const setUserRole = async (userId: string, role: UserRole) => {
  await User.updateOne({ _id: userId }, { $set: { role } }).exec();
};

const educatorService = new CommonService(Educator);

const collectUserUpdates = (body: Record<string, any>) => {
  const updates: Record<string, any> = {};
  [
    "firstName",
    "lastName",
    "username",
    "mobile",
    "email",
    "countryCode",
    "avatar",
    "heroImage",
    "bio",
    "headline",
    "location",
    "gender",
    "interests",
    "social",
  ].forEach((field) => {
    if (body[field] !== undefined && body[field] !== null) {
      updates[field] = body[field];
    }
  });

  if (body.userWebsite !== undefined && body.userWebsite !== null) {
    updates.website = body.userWebsite;
  } else if (body.website !== undefined && body.website !== null) {
    updates.website = body.website;
  }

  const avatarInput = body.profilePicture ?? body.avatar;
  const avatarValue = resolveUploadValue(avatarInput);
  if (avatarValue !== undefined) updates.avatar = avatarValue;

  const heroValue = resolveUploadValue(body.heroImage);
  if (heroValue !== undefined) updates.heroImage = heroValue;
  return updates;
};

const isAdminRole = (role: any) =>
  role === AdminRole.ADMIN ||
  role === AdminRole.SUPER_ADMIN ||
  role === AdminRole.SUB_ADMIN ||
  role === AdminRole.SUPPORT_ADMIN;

const markUserActive = async (userId: string, role: UserRole) => {
    await setUserRole(userId, role);
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        status: UserStatus.ACTIVE,
        verificationStatus: "verified",
      },
    }
  ).exec();
};

export class EducatorController {
  static async apply(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

      const existing = await Educator.findOne({ userId });
      if (existing) {
        return res
          .status(400)
          .json(new ApiError(400, "Educator application already submitted."));
      }

      const doc = await Educator.create({
        userId,
        bio: req.body.bio,
        specialization: req.body.specialization,
        qualifications: req.body.qualifications || [],
        certificates: req.body.certificates || [],
        experienceYears: req.body.experienceYears,
        status: "pending",
      });

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Educator application submitted"));
    } catch (error) {
      next(error);
    }
  }

  static async getMyApplication(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

      const doc = await Educator.findOne({ userId }).lean();
      if (!doc)
        return res
          .status(404)
          .json(new ApiError(404, "Application not found for this role"));

      const status =
        doc.status || ((doc as any).isApproved ? "approved" : "pending");

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { role: "educator", id: doc._id, status, data: doc },
            "Application fetched"
          )
        );
    } catch (error) {
      next(error);
    }
  }

  static async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const educator = await Educator.findById(id);
      if (!educator)
        return res.status(404).json(new ApiError(404, "Educator not found"));

      educator.status = "approved";
      await educator.save();

      await setUserRole(educator.userId.toString(), UserRole.EDUCATOR);
      await markUserActive(educator.userId.toString(), UserRole.EDUCATOR);

      return res
        .status(200)
        .json(new ApiResponse(200, educator, "Educator approved"));
    } catch (error) {
      next(error);
    }
  }

  static async list(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const statusFilter = req.query.status as string | undefined;
      const filter: any = {};
      if (statusFilter) filter.status = statusFilter;

      const result = await paginateModel(
        Educator,
        filter,
        req.query as any,
        undefined,
        { createdAt: -1 },
        { path: "userId" }
      );
      return res
        .status(200)
        .json(
          new ApiResponse(200, result, "Educator applications fetched")
        );
    } catch (error) {
      next(error);
    }
  }

  static async listPending(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "pending";
    return EducatorController.list(req, res, next);
  }

  static async listApproved(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "approved";
    return EducatorController.list(req, res, next);
  }

  static async listRejected(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "rejected";
    return EducatorController.list(req, res, next);
  }

  static async listSuspended(req: Request, res: Response, next: NextFunction) {
    (req as any).query.status = "suspended";
    return EducatorController.list(req, res, next);
  }

  private static resolveStatusParam(req: Request) {
    const statusParam = String((req.params as any).status || "").toLowerCase();
    const allowed = ["pending", "approved", "rejected", "suspended"];
    if (!allowed.includes(statusParam)) {
      throw new ApiError(400, "Invalid status provided");
    }
    return statusParam;
  }

  static async listByStatusParam(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const status = EducatorController.resolveStatusParam(req);
      const { id } = req.params;

      if (id) {
        const match = mongoose.Types.ObjectId.isValid(id)
          ? { status, $or: [{ _id: id }, { userId: id }] }
          : { status, userId: id };

        const doc = await Educator.findOne(match)
          .populate("userId")
          .lean();
        if (!doc)
          return res
            .status(404)
            .json(new ApiError(404, "Educator not found for given status"));
        return res
          .status(200)
          .json(new ApiResponse(200, doc, "Educator fetched successfully"));
      }

      (req as any).query.status = status;
      return EducatorController.list(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  static async createByStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const statusParam = EducatorController.resolveStatusParam(req);
      const userId = (req.body as any)?.userId;
      if (!userId) {
        return res
          .status(400)
          .json(new ApiError(400, "userId is required to create an educator"));
      }

      const payload = { ...req.body, userId, status: statusParam };
      const doc = await Educator.create(payload);

      if (statusParam === "approved") {
        await markUserActive(userId.toString(), UserRole.EDUCATOR);
      }

      return res
        .status(201)
        .json(new ApiResponse(201, doc, "Educator created successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async updateByStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const statusParam = EducatorController.resolveStatusParam(req);
      const bodyStatusRaw = req.body.status as string | undefined;
      const bodyStatus = bodyStatusRaw
        ? String(bodyStatusRaw).toLowerCase()
        : undefined;

      const allowed = ["pending", "approved", "rejected", "suspended"];
      if (bodyStatus && !allowed.includes(bodyStatus)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid status provided in body"));
      }

      const finalStatus = (bodyStatus as any) || statusParam;
      const { id } = req.params;
      if (!id) return res.status(400).json(new ApiError(400, "id is required"));

      const userStatus = req.body.userStatus as UserStatus | undefined;
      if (userStatus && !Object.values(UserStatus).includes(userStatus)) {
        return res
          .status(400)
          .json(new ApiError(400, "Invalid userStatus provided"));
      }

      const payload = { ...req.body, status: finalStatus };
      if (payload.status && typeof payload.status === "string")
        payload.status = payload.status.toLowerCase();
      const match = mongoose.Types.ObjectId.isValid(id)
        ? { $or: [{ _id: id }, { userId: id }] }
        : { userId: id };

      const updated = await Educator.findOneAndUpdate(match, payload, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        return res.status(404).json(new ApiError(404, "Educator not found"));
      }

      // Optional: update linked user basic fields if provided
      const userUpdates = collectUserUpdates(req.body);
      if (Object.keys(userUpdates).length > 0) {
        await User.updateOne({ _id: updated.userId }, { $set: userUpdates });
      }

      if (userStatus) {
        await User.updateOne(
          { _id: updated.userId },
          { $set: { status: userStatus } }
        );
      }

      if (finalStatus === "approved") {
        await markUserActive(updated.userId.toString(), UserRole.EDUCATOR);
      }

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Educator updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async removeByStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      EducatorController.resolveStatusParam(req);
      const { id } = req.params;
      if (!id) return res.status(400).json(new ApiError(400, "id is required"));

      const deleted = await Educator.findByIdAndDelete(id);
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Educator not found"));

      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Educator deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async getById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      const doc = await Educator.findById(id).populate("userId").lean();
      if (!doc)
        return res.status(404).json(new ApiError(404, "Educator not found"));

      res
        .status(200)
        .json(new ApiResponse(200, doc, "Educator application fetched"));
    } catch (error) {
      next(error);
    }
  }

  static async update(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      const payload = req.body ?? {};
      if (payload.status && typeof payload.status === "string")
        payload.status = payload.status.toLowerCase();
      if (payload.userStatus && typeof payload.userStatus === "string")
        payload.userStatus = payload.userStatus.toLowerCase();
      const updated = await Educator.findByIdAndUpdate(id, payload, {
        new: true,
        runValidators: true,
      });
      if (!updated)
        return res.status(404).json(new ApiError(404, "Educator not found"));

      if (payload.status === "approved" && isAdminRole((req as any).user?.role)) {
        await markUserActive(updated.userId.toString(), UserRole.EDUCATOR);
      }

      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Educator updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async remove(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const { id } = req.params;
      const deleted = await Educator.findByIdAndDelete(id);
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Educator not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Educator deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async updateSelf(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

      const payload = req.body ?? {};
      const updated = await Educator.findOneAndUpdate(
        { userId },
        payload,
        { new: true, runValidators: true }
      );
      if (!updated)
        return res.status(404).json(new ApiError(404, "Educator not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, updated, "Educator updated successfully"));
    } catch (error) {
      next(error);
    }
  }

  static async removeSelf(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<any> {
    try {
      const userId = (req as any).user?._id;
      if (!userId) return res.status(401).json(new ApiError(401, "Unauthorized"));

      const deleted = await Educator.findOneAndDelete({ userId });
      if (!deleted)
        return res.status(404).json(new ApiError(404, "Educator not found"));
      return res
        .status(200)
        .json(new ApiResponse(200, deleted, "Educator deleted successfully"));
    } catch (error) {
      next(error);
    }
  }
}
