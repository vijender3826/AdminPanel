import express from "express";
import { RoleController } from "./role.controller";
import { AdminRole } from "../../modals/admin.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticateToken, authorize } from "../../middlewares/authMiddleware";

const { createRole, getAllRoles, getRoleById, updateRoleById, deleteRoleById } =
  RoleController;

const router = express.Router();

router
  .get(
    "/",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(getAllRoles)
  )
  .post(
    "/",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(createRole)
  )
  .get(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(getRoleById)
  )
  .put(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(updateRoleById)
  )
  .delete(
    "/:id",
    authenticateToken,
    authorize(AdminRole.ADMIN),
    asyncHandler(deleteRoleById)
  );

export default router;
