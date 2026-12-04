import crypto from "crypto";
import mongoose, { Types } from "mongoose";
import Brand from "../modals/brand.model";
import Educator from "../modals/educator.model";
import Influencer from "../modals/influencer.model";
import Videographer from "../modals/videographer.model";
import SocialAccount from "../modals/socialAccount.model";
import Otp from "../modals/otp.model";
import { UserAddress } from "../modals/address.model";
import { ReferralCode } from "../modals/referral.model";
import { User, UserRole, UserStatus } from "../modals/user.model";
import { Notification, NotificationType } from "../modals/notification.model";
import {
  NotificationService,
  UserRole as NotifyRole,
  sendBulkPush,
} from "./notification.service";

/**
 * Account-level events triggered from the admin panel:
 *  - status change  -> in-app + push notification, "verified" flag
 *  - role change    -> role profile created/approved, notification, app switches role live
 *  - user delete    -> cascade delete of everything keyed by the user (profiles, Instagram link…)
 *  - broadcast      -> custom notification (with optional image) to all / a role / chosen users
 *
 * Push payloads carry `event` (+ `status` / `role`) so the app can refresh the user right away.
 */

type Actor = { _id?: string; role?: string } | undefined;

const ROLE_LABEL: Record<string, string> = {
  [UserRole.GENERAL_USER]: "User",
  [UserRole.INFLUENCER]: "Influencer",
  [UserRole.BRAND]: "Brand",
  [UserRole.VIDEOGRAPHER]: "Videographer",
  [UserRole.EDUCATOR]: "Educator",
};

const STATUS_COPY: Record<string, { title: string; message: string }> = {
  [UserStatus.ACTIVE]: {
    title: "Your account is verified ✅",
    message:
      "Good news! Our team has verified your CollabSkool account. You now have full access and a verified badge on your profile.",
  },
  [UserStatus.PENDING_VERIFICATION]: {
    title: "Account under review",
    message:
      "Your account is being reviewed by our team. We'll notify you as soon as it is verified.",
  },
  [UserStatus.INACTIVE]: {
    title: "Account deactivated",
    message:
      "Your CollabSkool account has been deactivated. Please contact support if you think this is a mistake.",
  },
  [UserStatus.SUSPENDED]: {
    title: "Account suspended",
    message:
      "Your CollabSkool account has been suspended. Please contact support for more details.",
  },
};

const PROFILE_STATUS_COPY: Record<string, (role: string) => { title: string; message: string }> = {
  approved: (role) => ({
    title: `${role} profile approved ✅`,
    message: `Your ${role.toLowerCase()} profile has been approved and verified. You can now start collaborating.`,
  }),
  pending: (role) => ({
    title: `${role} profile under review`,
    message: `Your ${role.toLowerCase()} profile is under review. We'll let you know once it's approved.`,
  }),
  rejected: (role) => ({
    title: `${role} profile not approved`,
    message: `Your ${role.toLowerCase()} profile was not approved. Please update your details or contact support.`,
  }),
  suspended: (role) => ({
    title: `${role} profile suspended`,
    message: `Your ${role.toLowerCase()} profile has been suspended. Please contact support for more details.`,
  }),
};

/** Maps user status -> the `verificationStatus` shown as the verified badge in the app. */
export const verificationForStatus = (status: string): "verified" | "pending" | "not-verified" => {
  if (status === UserStatus.ACTIVE) return "verified";
  if (status === UserStatus.PENDING_VERIFICATION) return "pending";
  return "not-verified";
};

const isAdminActor = (actor: Actor) =>
  !!actor?._id &&
  ["admin", "super_admin", "sub_admin", "support_admin"].includes(String(actor.role || ""));

const toNotifyRole = (role?: string): NotifyRole => {
  switch (role) {
    case UserRole.INFLUENCER:
      return NotifyRole.INFLUENCER;
    case UserRole.BRAND:
      return NotifyRole.BRAND;
    case UserRole.VIDEOGRAPHER:
      return NotifyRole.VIDEOGRAPHER;
    default:
      return NotifyRole.GENERAL_USER;
  }
};

const send = async (
  userId: string,
  role: string | undefined,
  actor: Actor,
  payload: { type: string; title: string; message: string; data?: Record<string, any> },
) => {
  const toRole = toNotifyRole(role);
  try {
    await NotificationService.send({
      ...payload,
      toUserId: userId,
      toRole,
      // Admin actor when available, otherwise a self-addressed system notification.
      fromUser: isAdminActor(actor)
        ? { _id: String(actor!._id), role: NotifyRole.ADMIN }
        : { _id: userId, role: toRole },
    });
  } catch (error: any) {
    console.error("[AccountEvents] notification failed", { userId, type: payload.type, error: error?.message });
  }
};

/* ------------------------------------------------------------------ */
/* Status                                                              */
/* ------------------------------------------------------------------ */

export const notifyAccountStatusChanged = async ({
  userId,
  status,
  previousStatus,
  actor,
}: {
  userId: string;
  status: string;
  previousStatus?: string;
  actor?: Actor;
}) => {
  if (!status || status === previousStatus) return;
  const user = await User.findById(userId).select("role verificationStatus").lean();
  if (!user) return;
  const copy = STATUS_COPY[status];
  if (!copy) return;
  await send(userId, user.role, actor, {
    type: NotificationType.ACCOUNT_STATUS_UPDATED,
    ...copy,
    data: {
      event: "account_status_updated",
      status,
      verificationStatus: user.verificationStatus,
      isVerified: user.verificationStatus === "verified",
    },
  });
};

/** Admin approved/rejected/suspended a role profile (influencer / brand / videographer). */
export const notifyProfileStatusChanged = async ({
  userId,
  role,
  status,
  previousStatus,
  actor,
}: {
  userId: string;
  role: UserRole;
  status: string;
  previousStatus?: string;
  actor?: Actor;
}) => {
  if (!status || status === previousStatus) return;
  const builder = PROFILE_STATUS_COPY[status];
  if (!builder) return;
  const label = ROLE_LABEL[role] || "Profile";
  await send(userId, role, actor, {
    type: NotificationType.ACCOUNT_STATUS_UPDATED,
    ...builder(label),
    data: {
      event: "account_status_updated",
      profileStatus: status,
      role,
      isVerified: status === "approved",
    },
  });
};

/* ------------------------------------------------------------------ */
/* Role                                                                */
/* ------------------------------------------------------------------ */

/** Creates (or re-approves) the profile document a role needs. Admin-assigned roles are approved. */
const ensureApprovedRoleProfile = async (userId: string, role: UserRole, user: any) => {
  const update = { $set: { status: "approved", isApproved: true } };
  // skipStatusNotify: the role-change notification already tells the user.
  const opts = { new: true, skipStatusNotify: true } as any;
  switch (role) {
    case UserRole.INFLUENCER:
      if (!(await Influencer.findOneAndUpdate({ userId }, update, opts))) {
        await Influencer.create({ userId, bio: user?.bio || "", status: "approved", isApproved: true });
      }
      break;
    case UserRole.BRAND:
      if (!(await Brand.findOneAndUpdate({ userId }, { $set: { status: "approved" } }, opts))) {
        await Brand.create({
          userId,
          companyName: [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || "Brand",
          status: "approved",
        });
      }
      break;
    case UserRole.VIDEOGRAPHER:
      if (!(await Videographer.findOneAndUpdate({ userId }, { $set: { status: "approved" } }, opts))) {
        await Videographer.create({ userId, shortBio: user?.bio || "", status: "approved" });
      }
      break;
    case UserRole.EDUCATOR:
      if (!(await Educator.findOneAndUpdate({ userId }, { $set: { status: "approved" } }, opts))) {
        await Educator.create({ userId, bio: user?.bio || "", status: "approved" });
      }
      break;
    default:
      break;
  }
};

/**
 * Admin changes a user's role. Takes effect immediately: the auth middleware reads the role
 * from the DB on every request, and the push tells the app to reload and switch dashboards.
 */
export const changeUserRole = async ({
  userId,
  role,
  actor,
}: {
  userId: string;
  role: UserRole;
  actor?: Actor;
}) => {
  if (!Object.values(UserRole).includes(role)) {
    throw new Error(`Invalid role: ${role}`);
  }
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");
  const previousRole = user.role;
  if (previousRole === role) return { changed: false, user };

  await ensureApprovedRoleProfile(userId, role, user);
  user.role = role;
  (user as any).roleAssignedAt = new Date();
  if (user.status === UserStatus.PENDING_VERIFICATION) {
    user.status = UserStatus.ACTIVE;
    user.verificationStatus = "verified";
  }
  await user.save();

  const label = ROLE_LABEL[role] || role;
  await send(userId, role, actor, {
    type: NotificationType.ROLE_UPDATED,
    title: `Your role is now ${label}`,
    message: `Our team updated your CollabSkool account to ${label}. Open the app to explore your new ${label.toLowerCase()} dashboard.`,
    data: { event: "role_updated", role, previousRole },
  });
  return { changed: true, user };
};

/* ------------------------------------------------------------------ */
/* Delete                                                              */
/* ------------------------------------------------------------------ */

/**
 * Deletes a user and everything keyed by them. Before this, deleting a user from the admin
 * panel left the Influencer profile + Instagram SocialAccount behind, so signing up again
 * with the same Instagram failed with "already connected to another CollabSkool account".
 */
export const deleteUserCascade = async (userId: string) => {
  const user = await User.findById(userId).lean();
  if (!user) return null;
  const uid = new Types.ObjectId(userId);
  const identifiers = [user.mobile, user.email].filter(Boolean);

  await Promise.all([
    Influencer.deleteMany({ userId: uid }),
    Brand.deleteMany({ userId: uid }),
    Videographer.deleteMany({ userId: uid }),
    Educator.deleteMany({ userId: uid }),
    SocialAccount.deleteMany({ userId: uid }),
    ReferralCode.deleteMany({ user: uid }),
    UserAddress.deleteMany({ user: uid }),
    Notification.deleteMany({ "to.user": uid }),
    identifiers.length
      ? Otp.deleteMany({ $or: [{ mobile: { $in: identifiers } }, { email: { $in: identifiers } }] })
      : Promise.resolve(),
  ]);
  await User.deleteOne({ _id: uid });
  return user;
};

/** Removes role profiles / social links whose user no longer exists (left by older deletes). */
export const cleanupOrphanedUserData = async () => {
  const userIds = new Set((await User.find({}).select("_id").lean()).map((u) => String(u._id)));
  const result: Record<string, number> = {};
  const models: Array<[string, mongoose.Model<any>]> = [
    ["influencers", Influencer as any],
    ["brands", Brand as any],
    ["videographers", Videographer as any],
    ["educators", Educator as any],
    ["socialaccounts", SocialAccount as any],
  ];
  for (const [name, model] of models) {
    const docs = await model.find({}).select("_id userId").lean();
    const orphanIds = docs.filter((d: any) => !userIds.has(String(d.userId))).map((d: any) => d._id);
    if (orphanIds.length) await model.deleteMany({ _id: { $in: orphanIds } });
    result[name] = orphanIds.length;
  }
  return result;
};

/* ------------------------------------------------------------------ */
/* Broadcast                                                           */
/* ------------------------------------------------------------------ */

export type BroadcastAudience = "all" | "role" | "users";

export const sendAdminBroadcast = async ({
  title,
  message,
  image,
  audience,
  role,
  userIds,
  adminId,
}: {
  title: string;
  message: string;
  image?: string;
  audience: BroadcastAudience;
  role?: string;
  userIds?: string[];
  adminId: string;
}) => {
  const filter: Record<string, any> = {};
  if (audience === "role") {
    if (!role || !Object.values(UserRole).includes(role as UserRole)) throw new Error("A valid role is required");
    filter.role = role;
  } else if (audience === "users") {
    const ids = (userIds || []).filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (!ids.length) throw new Error("Select at least one user");
    filter._id = { $in: ids.map((id) => new Types.ObjectId(id)) };
  }

  const users = await User.find(filter).select("_id role fcmToken deviceTokens notifications").lean();
  if (!users.length) return { broadcastId: null, recipients: 0, pushed: 0 };

  const broadcastId = crypto.randomUUID();
  const adminObjectId = new Types.ObjectId(adminId);
  const docs = users.map((u: any) => ({
    type: NotificationType.ADMIN_BROADCAST,
    title,
    message,
    ...(image ? { image } : {}),
    broadcastId,
    data: { event: "admin_broadcast" },
    to: { user: u._id, model: "User", role: toNotifyRole(u.role) },
    from: { user: adminObjectId, model: "Admin", role: "admin" },
  }));
  await Notification.insertMany(docs, { ordered: false });

  const pushTargets = users.filter((u: any) => u?.notifications?.push !== false);
  const pushed = await sendBulkPush({
    users: pushTargets as any[],
    title,
    message,
    image,
    data: { type: NotificationType.ADMIN_BROADCAST, event: "admin_broadcast", broadcastId },
  });

  return { broadcastId, recipients: users.length, pushed };
};
