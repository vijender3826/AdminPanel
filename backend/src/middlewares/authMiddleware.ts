import Admin, { AdminRole } from "../modals/admin.model";
import { config } from "../config/config";
import { User, UserRole } from "../modals/user.model";
import { generateAccessToken } from "../utils/token";
import jwt, { TokenExpiredError } from "jsonwebtoken";
import { Request, Response, NextFunction, RequestHandler } from "express";

export type Role =
  | "user"
  | "sales_person"
  | AdminRole.SUPER_ADMIN
  | AdminRole.ADMIN
  | AdminRole.SUB_ADMIN
  | AdminRole.SUPPORT_ADMIN;

interface AuthenticatedRequest extends Request {
  user?: {
    role: Role;
    _id: string;
    email?: string;
  };
}

interface SalesPersonAuthRequest extends Request {
  salesPersonAuth?: {
    _id: string;
    code?: string;
    email?: string;
    phone?: string;
    role: "sales_person";
  };
}

const APP_USER_ROLES = new Set<string>(Object.values(UserRole));

/**
 * App-user tokens carry the role from login time. An admin can change the role (or delete
 * the user) afterwards, so read the current role from the DB to make that effective at once.
 * Returns null when the user no longer exists. Admin / legacy "user" tokens are untouched.
 */
const resolveLiveRole = async (decoded: any): Promise<string | null> => {
  if (!APP_USER_ROLES.has(String(decoded?.role)) || !decoded?._id) return decoded?.role;
  const doc = await User.findById(decoded._id).select("role").lean();
  if (!doc) return null;
  return (doc as any).role || decoded.role;
};

export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const accessToken = req.header("Authorization")?.replace("Bearer ", "");
  const refreshToken = req.cookies?.refreshToken;

  if (!accessToken) {
    res.status(401).json({ status: false, message: "Access token missing." });
    return;
  }

  try {
    const decoded = jwt.verify(accessToken, config.jwt.secret) as any;
    const liveRole = await resolveLiveRole(decoded);
    if (liveRole === null) {
      return res
        .status(401)
        .json({ status: false, message: "Account not found. Please log in again." });
    }
    (req as AuthenticatedRequest).user = {
      role: liveRole as Role,
      email: decoded.email,
      _id: decoded._id || decoded._id,
    };
    return next();
  } catch (err) {
    if (err instanceof TokenExpiredError && refreshToken) {
      try {
        const decodedRefresh = jwt.verify(
          refreshToken,
          config.jwt.refreshSecret
        ) as any;

        const user = await getUserByRole(
          decodedRefresh.role,
          decodedRefresh._id
        );

        if (!user || user.refreshToken !== refreshToken) {
          return res
            .status(403)
            .json({ status: false, message: "Invalid refresh token." });
        }

        const newAccessToken = generateAccessToken({
          email: user.email,
          _id: user._id as string,
          role: user.role as any,
        });

        // Set new token in header (or optionally set cookie)
        res.setHeader("Authorization", `Bearer ${newAccessToken}`);
        (req as AuthenticatedRequest).user = {
          _id: user._id,
          role: user.role,
          email: user.email,
        };

        return next();
      } catch (refreshErr) {
        return res.status(401).json({
          status: false,
          message: "Session expired. Please log in again.",
        });
      }
    }
    return res
      .status(401)
      .json({ status: false, message: "Invalid or expired access token." });
  }
};

export const authenticateTokenOptional = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<any> => {
  const accessToken = req.header("Authorization")?.replace("Bearer ", "");
  if (!accessToken) return next();

  try {
    const decoded = jwt.verify(accessToken, config.jwt.secret) as any;
    const liveRole = await resolveLiveRole(decoded);
    if (liveRole !== null) {
      (req as AuthenticatedRequest).user = {
        role: liveRole as Role,
        email: decoded.email,
        _id: decoded._id || decoded._id,
      };
    }
  } catch {
    // Ignore invalid tokens on public routes.
  }

  return next();
};

export const authenticateSalesPersonToken: RequestHandler = (
  req,
  res,
  next
) => {
  const accessToken = req.header("Authorization")?.replace("Bearer ", "");
  if (!accessToken) {
    res.status(401).json({ status: false, message: "Access token missing." });
    return;
  }

  try {
    const decoded = jwt.verify(accessToken, config.jwt.secret) as any;
    if (decoded?.role !== "sales_person") {
      res.status(403).json({
        status: false,
        message: "Only sales persons can access this.",
      });
      return;
    }

    (req as SalesPersonAuthRequest).salesPersonAuth = {
      _id: decoded._id,
      role: decoded.role,
      email: decoded.email,
      phone: decoded.phone,
      code: decoded.code,
    };

    return next();
  } catch (error) {
    res
      .status(401)
      .json({ status: false, message: "Invalid or expired access token." });
    return;
  }
};

export const authorize =
  (...allowedRoles: Role[]): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).user;

    if (!user) {
      console.warn("Access denied: No user found in request.");
      res.status(401).json({
        success: false,
        status: 401,
        message: "Unauthorized. Please log in.",
      });
      return;
    }

    const expandedAllowedRoles = new Set<Role>(allowedRoles);
    if (allowedRoles.includes(AdminRole.ADMIN as Role)) {
      expandedAllowedRoles.add(AdminRole.SUPER_ADMIN);
    }

    if (!expandedAllowedRoles.has(user.role)) {
      console.warn(
        `Access denied for user ${user._id} with role '${user.role}'`
      );
      res.status(403).json({
        success: false,
        status: 403,
        message: `Forbidden: Your role '${user.role}' does not have permission to access this resource.`,
        allowedRoles,
      });
      return;
    }

    return next();
  };

const getUserByRole = async (role: Role, id: string) => {
  const modelMap: Record<Role, any> = {
    user: User,
    admin: Admin,
    super_admin: Admin,
    sub_admin: Admin,
    support_admin: Admin,
    sales_person: null as any,
  };
  const Model = modelMap[role];
  return Model?.findById(id);
};
