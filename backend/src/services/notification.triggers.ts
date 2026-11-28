import { Types } from "mongoose";
import Admin from "../modals/admin.model";
import Ticket from "../modals/ticket.model";
import Agent, { IAgent } from "../modals/agent.model";
import { User, UserStatus } from "../modals/user.model";
import Brand from "../modals/brand.model";
import Influencer from "../modals/influencer.model";
import Videographer from "../modals/videographer.model";
import { Campaign } from "../modals/campaign.model";
import { CampaignAssignment } from "../modals/campaignAssignment.model";
import Shoutout, {
  ShoutoutApplication,
} from "../modals/shoutout.model";
import { NotificationType } from "../modals/notification.model";
import { NotificationService, UserRole } from "./notification.service";

type MaybeObjectId = Types.ObjectId | string | null | undefined;

const toStringId = (value: MaybeObjectId): string | null => {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (value instanceof Types.ObjectId) return value.toHexString();
  if ((value as any)?._id instanceof Types.ObjectId)
    return ((value as any)._id as Types.ObjectId).toHexString();
  if ((value as any)?._id) return String((value as any)._id);
  return null;
};

const getDisplayName = (entity: any): string | undefined => {
  if (!entity) return undefined;
  return (
    entity.fullName ||
    entity.name ||
    [entity.firstName, entity.lastName].filter(Boolean).join(" ").trim() ||
    entity.username ||
    entity.email ||
    entity.mobile
  );
};

const formatCurrency = (value?: number | null): string | undefined => {
  if (!value && value !== 0) return undefined;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(value ?? 0);
  } catch {
    return value?.toString();
  }
};

const safeRun = async (label: string, fn: () => Promise<void>) => {
  try {
    await fn();
  } catch (error) {
    console.error(`[NotificationTrigger:${label}]`, error);
  }
};

const getActiveAdminIds = async (): Promise<string[]> => {
  const admins = await Admin.find({ status: true }).select("_id").lean();
  return admins.map((admin) => admin._id.toString());
};

const getDisplayNameFromUser = (user: any): string => {
  if (!user) return "User";
  return (
    user.fullName ||
    user.name ||
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.username ||
    user.email ||
    "User"
  );
};

const resolveUserIdFromProfile = async (
  profileId: string,
  role?: string
): Promise<string | null> => {
  const normalizedRole = String(role || "").toLowerCase();

  if (!profileId) return null;
  if (normalizedRole === "user") return profileId;

  if (normalizedRole === "brand") {
    const brand = (await Brand.findById(profileId).select("userId").lean()) as any;
    return brand?.userId ? String(brand.userId) : null;
  }

  if (normalizedRole === "influencer") {
    const influencer = (await Influencer.findById(profileId)
      .select("userId")
      .lean()) as any;
    return influencer?.userId ? String(influencer.userId) : null;
  }

  if (normalizedRole === "videographer") {
    const videographer = (await Videographer.findById(profileId)
      .select("userId")
      .lean()) as any;
    return videographer?.userId ? String(videographer.userId) : null;
  }

  return profileId;
};

const getUserById = async (userId: string) => {
  if (!userId) return null;
  return User.findById(userId)
    .select("firstName lastName fullName name username email role avatar")
    .lean();
};

const getCampaignRecipientUsers = async (campaign: any) => {
  const targetUser = String(campaign?.targetUser || "").toLowerCase();
  if (!["influencer", "videographer"].includes(targetUser)) return [];

  const profileFilter =
    targetUser === "influencer"
      ? {
          $or: [{ isApproved: true }, { status: "approved" }],
        }
      : {
          status: "approved",
        };

  const profileModel: any =
    targetUser === "influencer" ? Influencer : Videographer;
  const profiles = (await profileModel
    .find({
      ...profileFilter,
      userId: { $exists: true, $ne: null },
    })
    .select("userId")
    .lean()) as any[];

  const userIds = [...new Set(profiles.map((profile) => String(profile.userId)).filter(Boolean))];
  if (!userIds.length) return [];

  return User.find({
    _id: { $in: userIds },
    role: targetUser,
    status: UserStatus.ACTIVE,
  })
    .select("firstName lastName fullName name username email role avatar")
    .lean();
};

const notifyUser = async ({
  userId,
  role,
  type,
  title,
  message,
  fromUser,
  data,
}: {
  userId: string;
  role: string;
  type: NotificationType;
  title: string;
  message: string;
  fromUser?: { _id: string; role: UserRole };
  data?: Record<string, string | number | boolean | null | undefined>;
}) => {
  if (!userId) return;
  await NotificationService.send({
    type,
    title,
    message,
    toUserId: userId,
    toRole: role as UserRole,
    data,
    fromUser:
      fromUser || {
        _id: userId,
        role: role as UserRole,
      },
  });
};

export const notifyCampaignCreated = async ({
  campaignId,
}: {
  campaignId: string;
}) => {
  await safeRun("campaignCreated", async () => {
    const campaign = (await Campaign.findById(campaignId).lean()) as any;
    if (!campaign) return;

    const creator = await getUserById(String(campaign.creatorId));
    if (!creator) return;

    await notifyUser({
      userId: String(creator._id),
      role: String(creator.role || "user"),
      type: NotificationType.CAMPAIGN_CREATED,
      title: `Campaign "${campaign.name}" created`,
      message: `Your campaign "${campaign.name}" is now ${
        campaign.status || "pending"
      }.`,
      data: {
        campaignId: String(campaign._id),
        campaignTarget: String(campaign.targetUser || ""),
      },
    });

    const recipients = await getCampaignRecipientUsers(campaign);
    const notificationTitle = `New campaign available: ${campaign.name}`;
    const notificationMessage = `A new ${campaign.targetUser || "campaign"} "${campaign.name}" is available. Apply now.`;

    await Promise.all(
      recipients
        .filter((recipient: any) => String(recipient._id) !== String(creator._id))
        .map((recipient: any) =>
          notifyUser({
            userId: String(recipient._id),
            role: String(recipient.role || campaign.targetUser || "user"),
            type: NotificationType.CAMPAIGN_CREATED,
            title: notificationTitle,
            message: notificationMessage,
            data: {
              campaignId: String(campaign._id),
              campaignTarget: String(campaign.targetUser || ""),
            },
            fromUser: {
              _id: String(creator._id),
              role: String(creator.role || "brand") as UserRole,
            },
          }),
        ),
    );
  });
};

export const notifyCampaignActivated = async ({
  campaignId,
}: {
  campaignId: string;
}) => {
  await safeRun("campaignActivated", async () => {
    const campaign = (await Campaign.findById(campaignId).lean()) as any;
    if (!campaign) return;

    const creator = await getUserById(String(campaign.creatorId));
    if (!creator) return;

    await notifyUser({
      userId: String(creator._id),
      role: String(creator.role || "user"),
      type: NotificationType.CAMPAIGN_UPDATED,
      title: `Campaign "${campaign.name}" is active`,
      message: `Your campaign "${campaign.name}" is now active and visible to eligible users.`,
      data: {
        campaignId: String(campaign._id),
        campaignTarget: String(campaign.targetUser || ""),
        status: String(campaign.status || "active"),
      },
    });

    const recipients = await getCampaignRecipientUsers(campaign);
    const notificationTitle = `New campaign available: ${campaign.name}`;
    const notificationMessage = `A campaign "${campaign.name}" is now active. Apply now.`;

    await Promise.all(
      recipients
        .filter((recipient: any) => String(recipient._id) !== String(creator._id))
        .map((recipient: any) =>
          notifyUser({
            userId: String(recipient._id),
            role: String(recipient.role || campaign.targetUser || "user"),
            type: NotificationType.CAMPAIGN_UPDATED,
            title: notificationTitle,
            message: notificationMessage,
            data: {
              campaignId: String(campaign._id),
              campaignTarget: String(campaign.targetUser || ""),
              status: String(campaign.status || "active"),
            },
            fromUser: {
              _id: String(creator._id),
              role: String(creator.role || "brand") as UserRole,
            },
          }),
        ),
    );
  });
};

export const notifyCampaignAssignmentCreated = async ({
  assignmentId,
}: {
  assignmentId: string;
}) => {
  await safeRun("campaignAssignmentCreated", async () => {
    const assignment = (await CampaignAssignment.findById(assignmentId).lean()) as any;
    if (!assignment) return;

    const campaign = (await Campaign.findById(assignment.campaign).lean()) as any;
    if (!campaign) return;

    const acceptorUserId = await resolveUserIdFromProfile(
      String(assignment.acceptorId),
      assignment.acceptorRole,
    );
    const acceptor = acceptorUserId ? await getUserById(acceptorUserId) : null;
    if (!acceptorUserId || !acceptor) return;

    const creator = await getUserById(String(campaign.creatorId));
    const creatorName = getDisplayNameFromUser(creator);

    await notifyUser({
      userId: acceptorUserId,
      role: String(acceptor.role || assignment.acceptorRole || "user"),
      type: NotificationType.CAMPAIGN_INVITATION,
      title: `New campaign invitation from ${creatorName}`,
      message: `You have been invited to "${campaign.name}"${campaign.status ? ` (${campaign.status})` : ""}.`,
      fromUser: {
        _id: String(campaign.creatorId),
        role: String(creator?.role || "user") as UserRole,
      },
    });
  });
};

export const notifyCampaignApplicationCreated = async ({
  assignmentId,
}: {
  assignmentId: string;
}) => {
  await safeRun("campaignApplicationCreated", async () => {
    const assignment = (await CampaignAssignment.findById(assignmentId).lean()) as any;
    if (!assignment) return;

    const campaign = (await Campaign.findById(assignment.campaign).lean()) as any;
    if (!campaign) return;

    const creator = await getUserById(String(campaign.creatorId));
    const applicantUserId = await resolveUserIdFromProfile(
      String(assignment.acceptorId),
      assignment.acceptorRole,
    );
    const applicant = applicantUserId ? await getUserById(applicantUserId) : null;
    if (!creator || !applicant || !applicantUserId) return;

    const applicantName = getDisplayNameFromUser(applicant);

    await notifyUser({
      userId: String(campaign.creatorId),
      role: String(creator.role || "user"),
      type: NotificationType.CAMPAIGN_APPLICATION,
      title: `New campaign application for "${campaign.name}"`,
      message: `${applicantName} has applied for "${campaign.name}".`,
      fromUser: {
        _id: applicantUserId,
        role: String(applicant.role || "user") as UserRole,
      },
    });
  });
};

export const notifyCampaignAssignmentStatus = async ({
  assignmentId,
  status,
}: {
  assignmentId: string;
  status: "accepted" | "rejected";
}) => {
  await safeRun("campaignAssignmentStatus", async () => {
    const assignment = (await CampaignAssignment.findById(assignmentId).lean()) as any;
    if (!assignment) return;

    const campaign = (await Campaign.findById(assignment.campaign).lean()) as any;
    if (!campaign) return;

    const acceptorUserId = await resolveUserIdFromProfile(
      String(assignment.acceptorId),
      assignment.acceptorRole,
    );
    const acceptor = acceptorUserId ? await getUserById(acceptorUserId) : null;
    const creator = await getUserById(String(campaign.creatorId));
    if (!acceptorUserId || !acceptor || !creator) return;

    const acceptorName = getDisplayNameFromUser(acceptor);
    const creatorName = getDisplayNameFromUser(creator);
    const isAccepted = status === "accepted";

    await Promise.all([
      notifyUser({
        userId: String(campaign.creatorId),
        role: String(creator.role || "user"),
        type: NotificationType.CAMPAIGN_INVITATION_STATUS,
        title: `Campaign invitation ${isAccepted ? "accepted" : "declined"}`,
        message: `${acceptorName} has ${
          isAccepted ? "accepted" : "declined"
        } your invitation for "${campaign.name}".`,
        fromUser: {
          _id: acceptorUserId,
          role: String(acceptor.role || "user") as UserRole,
        },
      }),
      notifyUser({
        userId: acceptorUserId,
        role: String(acceptor.role || "user"),
        type: NotificationType.CAMPAIGN_INVITATION_STATUS,
        title: `Invitation ${isAccepted ? "accepted" : "declined"}`,
        message: `You ${isAccepted ? "accepted" : "declined"} the invitation from ${creatorName} for "${campaign.name}".`,
        fromUser: {
          _id: String(campaign.creatorId),
          role: String(creator.role || "user") as UserRole,
        },
      }),
    ]);
  });
};

export const notifyCampaignCompleted = async ({
  campaignId,
}: {
  campaignId: string;
}) => {
  await safeRun("campaignCompleted", async () => {
    const campaign = (await Campaign.findById(campaignId).lean()) as any;
    if (!campaign) return;

    const creator = await getUserById(String(campaign.creatorId));
    if (!creator) return;

    await notifyUser({
      userId: String(creator._id),
      role: String(creator.role || "user"),
      type: NotificationType.CAMPAIGN_COMPLETED,
      title: `Campaign "${campaign.name}" completed`,
      message: `Your campaign "${campaign.name}" has been completed successfully.`,
    });

    const approvedAcceptors = Array.isArray((campaign as any).approvedAcceptors)
      ? (campaign as any).approvedAcceptors
      : Array.isArray((campaign as any).acceptors)
        ? (campaign as any).acceptors.filter(
            (acceptor: any) => acceptor.acceptanceStatus === "accepted",
          )
        : [];

    await Promise.all(
      approvedAcceptors.map(async (acceptor: any) => {
        const acceptorUserId = await resolveUserIdFromProfile(
          String(acceptor.acceptorId),
          acceptor.acceptorRole,
        );
        if (!acceptorUserId) return;
        const acceptorUser = await getUserById(acceptorUserId);
        if (!acceptorUser) return;

        await notifyUser({
          userId: acceptorUserId,
          role: String(acceptorUser.role || acceptor.acceptorRole || "user"),
          type: NotificationType.CAMPAIGN_COMPLETED,
          title: `Campaign "${campaign.name}" completed`,
          message: `The campaign "${campaign.name}" is now completed. Great work.`,
          fromUser: {
            _id: String(campaign.creatorId),
            role: String(creator.role || "user") as UserRole,
          },
        });
      }),
    );
  });
};

export const notifyCampaignStatusUpdated = async ({
  campaignId,
  previousStatus,
  nextStatus,
}: {
  campaignId: string;
  previousStatus?: string;
  nextStatus: string;
}) => {
  await safeRun("campaignStatusUpdated", async () => {
    const campaign = (await Campaign.findById(campaignId).lean()) as any;
    if (!campaign) return;

    const creator = await getUserById(String(campaign.creatorId));
    if (!creator) return;

    await notifyUser({
      userId: String(creator._id),
      role: String(creator.role || "user"),
      type: NotificationType.CAMPAIGN_UPDATED,
      title: `Campaign "${campaign.name}" ${nextStatus}`,
      message: previousStatus
        ? `Your campaign "${campaign.name}" changed from ${previousStatus} to ${nextStatus}.`
        : `Your campaign "${campaign.name}" status is now ${nextStatus}.`,
    });
  });
};

export const notifyShoutoutCreated = async ({
  shoutoutId,
}: {
  shoutoutId: string;
}) => {
  await safeRun("shoutoutCreated", async () => {
    const shoutout = (await Shoutout.findById(shoutoutId).lean()) as any;
    if (!shoutout) return;

    const creator = await getUserById(String(shoutout.creatorId));
    const creatorName = getDisplayNameFromUser(creator);

    if (shoutout.shoutoutType === "celebrity" && shoutout.shoutoutForId) {
      const recipientUserId = await resolveUserIdFromProfile(
        String(shoutout.shoutoutForId),
        String(shoutout.targetUserType),
      );
      const recipient = recipientUserId ? await getUserById(recipientUserId) : null;
      if (!recipientUserId || !recipient) return;

      await notifyUser({
        userId: recipientUserId,
        role: String(recipient.role || "user"),
        type: NotificationType.SHOUTOUT_CREATED,
        title: `New shoutout request from ${creatorName}`,
        message: `You have a new shoutout request for "${shoutout.name}".`,
        data: {
          shoutoutId: String(shoutout._id),
          shoutoutType: String(shoutout.shoutoutType || ""),
        },
        fromUser: {
          _id: String(shoutout.creatorId),
          role: String(creator?.role || "user") as UserRole,
        },
      });
    }
  });
};

export const notifyShoutoutApplicationCreated = async ({
  applicationId,
}: {
  applicationId: string;
}) => {
  await safeRun("shoutoutApplicationCreated", async () => {
    const application = (await ShoutoutApplication.findById(applicationId).lean()) as any;
    if (!application) return;

    const shoutout = (await Shoutout.findById(application.shoutoutId).lean()) as any;
    if (!shoutout) return;

    const creator = await getUserById(String(shoutout.creatorId));
    const applicant = await getUserById(String(application.applicantId));
    if (!creator || !applicant) return;

    const applicantName = getDisplayNameFromUser(applicant);

    await notifyUser({
      userId: String(shoutout.creatorId),
      role: String(creator.role || "user"),
      type: NotificationType.SHOUTOUT_APPLICATION,
      title: `New application for "${shoutout.name}"`,
      message: `${applicantName} has applied for your shoutout "${shoutout.name}".`,
      fromUser: {
        _id: String(applicant._id),
        role: String(applicant.role || "user") as UserRole,
      },
    });
  });
};

export const notifyShoutoutStatusUpdate = async ({
  shoutoutId,
  status,
}: {
  shoutoutId: string;
  status: string;
}) => {
  await safeRun("shoutoutStatusUpdate", async () => {
    const shoutout = (await Shoutout.findById(shoutoutId).lean()) as any;
    if (!shoutout) return;

    const creator = await getUserById(String(shoutout.creatorId));
    const creatorName = getDisplayNameFromUser(creator);
    const statusLabel = status.replace(/_/g, " ");

    if (shoutout.shoutoutType === "celebrity" && shoutout.shoutoutForId) {
      const recipient = await getUserById(String(shoutout.shoutoutForId));
      if (!recipient) return;

      const notifications: Promise<void>[] = [];

      notifications.push(
        notifyUser({
          userId: String(recipient._id),
          role: String(recipient.role || "user"),
          type: NotificationType.SHOUTOUT_STATUS_UPDATE,
          title: `Shoutout ${statusLabel}`,
          message: `Your shoutout request "${shoutout.name}" has been ${statusLabel} by ${creatorName}.`,
          fromUser: {
            _id: String(shoutout.creatorId),
            role: String(creator?.role || "user") as UserRole,
          },
        }),
      );

      if (status === "accepted") {
        notifications.push(
          notifyUser({
            userId: String(creator?._id),
            role: String(creator?.role || "user"),
            type: NotificationType.SHOUTOUT_STATUS_UPDATE,
            title: `Shoutout ${statusLabel}`,
            message: `Your shoutout request "${shoutout.name}" is now ${statusLabel}.`,
            fromUser: {
              _id: String(recipient._id),
              role: String(recipient.role || "user") as UserRole,
            },
          }),
        );
      }

      await Promise.all(notifications);
    }
  });
};

export const notifyShoutoutApplicationStatus = async ({
  applicationId,
  status,
}: {
  applicationId: string;
  status: string;
}) => {
  await safeRun("shoutoutApplicationStatus", async () => {
    const application = (await ShoutoutApplication.findById(applicationId).lean()) as any;
    if (!application) return;

    const shoutout = (await Shoutout.findById(application.shoutoutId).lean()) as any;
    if (!shoutout) return;

    const creator = await getUserById(String(shoutout.creatorId));
    const applicant = await getUserById(String(application.applicantId));
    if (!creator || !applicant) return;

    const creatorName = getDisplayNameFromUser(creator);
    const applicantName = getDisplayNameFromUser(applicant);
    const statusLabel = status.replace(/_/g, " ").trim();
    const statusMessage =
      statusLabel === "accepted"
        ? "accepted"
        : statusLabel === "rejected"
          ? "rejected"
          : statusLabel === "completed"
            ? "approved and completed"
            : statusLabel === "revision requested"
              ? "sent back for revision"
              : statusLabel;

    await Promise.all([
      notifyUser({
        userId: String(applicant._id),
        role: String(applicant.role || "user"),
        type: NotificationType.SHOUTOUT_APPLICATION_STATUS,
        title: `Application ${statusLabel}`,
        message: `Your application for "${shoutout.name}" has been ${statusMessage} by ${creatorName}.`,
        fromUser: {
          _id: String(shoutout.creatorId),
          role: String(creator.role || "user") as UserRole,
        },
      }),
      notifyUser({
        userId: String(creator._id),
        role: String(creator.role || "user"),
        type: NotificationType.SHOUTOUT_APPLICATION_STATUS,
        title: `Application ${statusLabel}`,
        message: `${applicantName}'s application for "${shoutout.name}" has been ${statusMessage}.`,
        fromUser: {
          _id: String(applicant._id),
          role: String(applicant.role || "user") as UserRole,
        },
      }),
    ]);
  });
};

export const notifyOrderCreated = async (order: any) => {
  await safeRun("orderCreated", async () => {
    const buyerId = toStringId(order.buyer?.networkId);
    const sellerId = toStringId(order.seller?.networkId);
    if (!buyerId || !sellerId) return;

    const buyerName =
      order.buyer?.name || order.buyer?.businessName || "Customer";
    const sellerName =
      order.seller?.name || order.seller?.businessName || "Seller";
    const adminIds = await getActiveAdminIds();
    const amount = formatCurrency(order.finalAmount ?? order.totalAmount);
    const orderCode = `ORD-${(order as any)._id
      .toString()
      .slice(-6)
      .toUpperCase()}`;
    const itemCount = Array.isArray(order.items) ? order.items.length : 0;
    const itemSummary =
      itemCount > 0
        ? `${itemCount} item${itemCount > 1 ? "s" : ""}`
        : "an order";

    await NotificationService.send(
      {
        type: NotificationType.ORDER_CREATED,
        toUserId: sellerId,
        toRole: UserRole.USER,
        title: `New order ${orderCode}`,
        message: `${buyerName} placed ${itemSummary}${
          amount ? ` worth ${amount}` : ""
        }.`,
      },
      { _id: buyerId, role: UserRole.USER }
    );

    await NotificationService.send(
      {
        type: NotificationType.ORDER_CONFIRMATION,
        toUserId: buyerId,
        toRole: UserRole.USER,
        title: "Order placed successfully",
        message: `We received your order ${orderCode}${
          amount ? ` for ${amount}` : ""
        }. We'll keep you posted on every update.`,
      },
      { _id: sellerId, role: UserRole.USER }
    );

    await Promise.all(
      adminIds.map((adminId) =>
        NotificationService.send(
          {
            type: NotificationType.ORDER_CREATED_ADMIN,
            toUserId: adminId,
            toRole: UserRole.ADMIN,
            title: `Order ${orderCode} created`,
            message: `${buyerName} placed ${itemSummary}${
              amount ? ` worth ${amount}` : ""
            } with ${sellerName}.`,
          },
          { _id: buyerId, role: UserRole.USER }
        )
      )
    );
  });
};

export const notifyTicketCreated = async (ticketId: MaybeObjectId) => {
  await safeRun("ticketCreated", async () => {
    const ticket = await Ticket.findById(ticketId)
      .populate("requester", "firstName lastName fullName email phone")
      .lean();
    if (!ticket) return;

    const requesterId = toStringId(ticket.requester);
    if (!requesterId) return;

    const requesterName = getDisplayName(ticket.requester) || "Customer";
    const adminIds = await getActiveAdminIds();

    await NotificationService.send(
      {
        type: NotificationType.TICKET_CREATED,
        toUserId: requesterId,
        toRole: UserRole.USER,
        title: "Support ticket created",
        message: `We've received your ticket "${
          ticket.title || "Support Request"
        }". Our team will reach out shortly.`,
      },
      { _id: requesterId, role: UserRole.USER }
    );

    await Promise.all(
      adminIds.map((adminId) =>
        NotificationService.send(
          {
            type: NotificationType.TICKET_CREATED_ADMIN,
            toUserId: adminId,
            toRole: UserRole.ADMIN,
            title: "New support ticket",
            message: `${requesterName} raised "${
              ticket.title || "Support Request"
            }".`,
          },
          { _id: requesterId, role: UserRole.USER }
        )
      )
    );
  });
};

export const notifyTicketAssignment = async (
  ticketId: MaybeObjectId,
  agent?: IAgent | null
) => {
  await safeRun("ticketAssignment", async () => {
    const ticket = await Ticket.findById(ticketId)
      .populate("requester", "firstName lastName fullName email phone")
      .lean();
    if (!ticket) return;

    const requesterId = toStringId(ticket.requester);
    if (!requesterId) return;

    const agentName =
      getDisplayName(agent) ||
      (ticket.assignee
        ? getDisplayName(
            await Agent.findById(ticket.assignee).select("name").lean()
          )
        : undefined) ||
      "our support specialist";

    await NotificationService.send(
      {
        type: NotificationType.TICKET_ASSIGNED,
        toUserId: requesterId,
        toRole: UserRole.USER,
        title: "Ticket assigned",
        message: `Your ticket "${
          ticket.title || "Support Request"
        }" is now handled by ${agentName}.`,
      },
      { _id: requesterId, role: UserRole.USER }
    );
  });
};

export const notifyTicketStatusChange = async (
  ticketId: MaybeObjectId,
  status: string
) => {
  await safeRun("ticketStatusChange", async () => {
    const ticket = await Ticket.findById(ticketId)
      .populate("requester", "firstName lastName fullName email phone")
      .lean();
    if (!ticket) return;

    const requesterId = toStringId(ticket.requester);
    if (!requesterId) return;

    await NotificationService.send(
      {
        type: NotificationType.TICKET_STATUS_UPDATE,
        toUserId: requesterId,
        toRole: UserRole.USER,
        title: "Ticket status updated",
        message: `Your ticket "${
          ticket.title || "Support Request"
        }" is now marked as "${status.replace(/_/g, " ")}".`,
      },
      { _id: requesterId, role: UserRole.USER }
    );
  });
};
