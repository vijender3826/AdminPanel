import { User } from "../modals/user.model";
import { Types, PipelineStage } from "mongoose";
import {
  ChatMessagePayload,
  ChatMessageType,
  Message,
  IMessage,
} from "../modals/message.model";
import {
  decryptChatPayload,
  encryptChatPayload,
} from "../utils/chatCrypto";

interface ConversationSummary {
  _id: string;
  participant: {
    _id: string;
    name?: string;
    username?: string;
    avatar?: string;
  };
  unreadCount: number;
  lastMessage: SerializedMessage | null;
}

interface AdminConversationSummary {
  _id: string;
  conversationId: string;
  participantIds: string[];
  participants: Array<{
    _id: string;
    name?: string;
    username?: string;
    avatar?: string;
    role?: string;
    email?: string;
  }>;
  unreadCount: number;
  messageCount: number;
  lastMessage: SerializedMessage | null;
  lastActivityAt: Date;
}

const safeStringExpression = (path: string) => ({
  $cond: [
    { $isArray: path },
    { $ifNull: [{ $arrayElemAt: [path, 0] }, ""] },
    { $ifNull: [path, ""] },
  ],
});

export interface SerializedMessage {
  _id: string;
  text: string;
  messageType: ChatMessageType;
  attachments: ChatMessagePayload["attachments"];
  payment: ChatMessagePayload["payment"];
  metadata: ChatMessagePayload["metadata"];
  clientMessageId?: string;
  createdAt: Date;
  updatedAt: Date;
  senderId: string;
  receiverId: string;
  readAt: Date | null;
  status: "sent" | "delivered" | "read";
}

const toObjectId = (id: string): Types.ObjectId => new Types.ObjectId(id);

const serializeMessage = (message: any): SerializedMessage => {
  const sender =
    typeof message.sender === "string"
      ? message.sender
      : (message.sender as Types.ObjectId)?.toString();
  const receiver =
    typeof message.receiver === "string"
      ? message.receiver
      : (message.receiver as Types.ObjectId)?.toString();
  const decrypted = decryptChatPayload<ChatMessagePayload>(message.text);

  return {
    _id: message._id.toString(),
    text: (decrypted?.text ?? "").toString(),
    messageType: (decrypted?.messageType as ChatMessageType) || "text",
    attachments: Array.isArray(decrypted?.attachments)
      ? decrypted.attachments
      : [],
    payment: decrypted?.payment || null,
    metadata: decrypted?.metadata || {},
    clientMessageId:
      (decrypted?.metadata as Record<string, any> | undefined)?.clientMessageId?.toString(),
    status: (message.status as SerializedMessage["status"]) || "sent",
    senderId: sender || "",
    receiverId: receiver || "",
    createdAt: message.createdAt as Date,
    updatedAt: message.updatedAt as Date,
    readAt: (message.readAt as Date) || null,
  };
};

export class ChatService {
  static serialize(message: IMessage): SerializedMessage {
    return serializeMessage(
      typeof message.toObject === "function" ? message.toObject() : message
    );
  }

  static async createMessage(
    senderId: string,
    receiverId: string,
    payload: ChatMessagePayload | string
  ): Promise<SerializedMessage> {
    const normalizedPayload: ChatMessagePayload =
      typeof payload === "string"
        ? { text: payload, messageType: "text" }
        : {
            text: (payload?.text ?? "").toString(),
            messageType: payload?.messageType || "text",
            attachments: Array.isArray(payload?.attachments)
              ? payload.attachments
              : [],
            payment: payload?.payment || null,
            metadata: payload?.metadata || {},
          };

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      text: encryptChatPayload(normalizedPayload),
      status: "sent",
    });
    return this.serialize(message);
  }

  static async getConversationSummaries(
    userId: string
  ): Promise<ConversationSummary[]> {
    const userObjectId = toObjectId(userId);

    const pipeline: PipelineStage[] = [
      {
        $match: {
          $or: [{ sender: userObjectId }, { receiver: userObjectId }],
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $addFields: {
          participantId: {
            $cond: [{ $eq: ["$sender", userObjectId] }, "$receiver", "$sender"],
          },
          isUnread: {
            $cond: [
              {
                $and: [
                  { $eq: ["$receiver", userObjectId] },
                  { $ne: ["$status", "read"] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
      {
        $group: {
          _id: "$participantId",
          lastMessage: { $first: "$$ROOT" },
          unreadCount: { $sum: "$isUnread" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "participant",
        },
      },
      { $unwind: "$participant" },
      {
        $project: {
          _id: 1,
          unreadCount: 1,
            participant: {
              _id: "$participant._id",
              name: {
                $trim: {
                  input: {
                    $concat: [
                      safeStringExpression("$participant.firstName"),
                      " ",
                      safeStringExpression("$participant.lastName"),
                    ],
                  },
                },
              },
            username: "$participant.username",
            avatar: "$participant.avatar",
          },
          lastMessage: {
            _id: "$lastMessage._id",
            text: "$lastMessage.text",
            messageType: "$lastMessage.messageType",
            status: "$lastMessage.status",
            sender: "$lastMessage.sender",
            receiver: "$lastMessage.receiver",
            createdAt: "$lastMessage.createdAt",
            updatedAt: "$lastMessage.updatedAt",
            readAt: "$lastMessage.readAt",
          },
        },
      },
      { $sort: { "lastMessage.createdAt": -1 } },
    ] as PipelineStage[];

    const results = await Message.aggregate(pipeline);
    return results.map((item: any) => ({
      _id: item._id.toString(),
      participant: {
        _id: item.participant._id.toString(),
        name: item.participant.name,
        username: item.participant.username,
        avatar: item.participant.avatar,
      },
      unreadCount: item.unreadCount || 0,
      lastMessage: item.lastMessage
        ? serializeMessage({
            ...item.lastMessage,
            _id: item.lastMessage._id,
            sender: item.lastMessage.sender,
            receiver: item.lastMessage.receiver,
          })
        : null,
    }));
  }

  static async getAdminConversationSummaries(
    page: number = 1,
    limit: number = 20,
    search?: string
  ): Promise<{
    result: AdminConversationSummary[];
    pagination: {
      totalItems: number;
      totalPages: number;
      currentPage: number;
      itemsPerPage: number;
    };
  }> {
    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (safePage - 1) * safeLimit;
    const searchTerm = (search ?? "").trim();
    const escapedSearch = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const searchRegex = searchTerm ? new RegExp(escapedSearch, "i") : null;

    const pipeline: PipelineStage[] = [
      {
        $match: {
          sender: { $type: "objectId" },
          receiver: { $type: "objectId" },
        },
      },
      {
        $addFields: {
          pairKey: {
            $cond: [
              { $lt: ["$sender", "$receiver"] },
              {
                $concat: [
                  { $toString: "$sender" },
                  "__",
                  { $toString: "$receiver" },
                ],
              },
              {
                $concat: [
                  { $toString: "$receiver" },
                  "__",
                  { $toString: "$sender" },
                ],
              },
            ],
          },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$pairKey",
          participantIds: { $addToSet: "$sender" },
          participantReceivers: { $addToSet: "$receiver" },
          lastMessage: { $first: "$$ROOT" },
          messageCount: { $sum: 1 },
          unreadCount: {
            $sum: {
              $cond: [{ $ne: ["$status", "read"] }, 1, 0],
            },
          },
          lastActivityAt: { $first: "$createdAt" },
        },
      },
      {
        $addFields: {
          participantIds: {
            $setUnion: ["$participantIds", "$participantReceivers"],
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "participantIds",
          foreignField: "_id",
          as: "participants",
        },
      },
      {
        $project: {
          _id: 1,
          participantIds: 1,
          messageCount: 1,
          unreadCount: 1,
          lastActivityAt: 1,
          participants: {
            $map: {
              input: "$participantIds",
              as: "participantId",
              in: {
                $let: {
                  vars: {
                    participant: {
                      $arrayElemAt: [
                        {
                          $filter: {
                            input: "$participants",
                            as: "item",
                            cond: {
                              $eq: ["$$item._id", "$$participantId"],
                            },
                          },
                        },
                        0,
                      ],
                    },
                  },
                  in: {
                    _id: { $toString: "$$participant._id" },
                    name: {
                      $trim: {
                        input: {
                          $concat: [
                            safeStringExpression("$$participant.firstName"),
                            " ",
                            safeStringExpression("$$participant.lastName"),
                          ],
                        },
                      },
                    },
                    username: "$$participant.username",
                    avatar: "$$participant.avatar",
                    role: "$$participant.role",
                    email: "$$participant.email",
                  },
                },
              },
            },
          },
          lastMessage: {
            _id: "$lastMessage._id",
            text: "$lastMessage.text",
            messageType: "$lastMessage.messageType",
            attachments: "$lastMessage.attachments",
            payment: "$lastMessage.payment",
            metadata: "$lastMessage.metadata",
            status: "$lastMessage.status",
            sender: "$lastMessage.sender",
            receiver: "$lastMessage.receiver",
            createdAt: "$lastMessage.createdAt",
            updatedAt: "$lastMessage.updatedAt",
            readAt: "$lastMessage.readAt",
          },
        },
      },
      { $sort: { lastActivityAt: -1 } },
    ];

    if (searchRegex) {
      pipeline.push({
        $match: {
          $or: [
            { "participants.name": searchRegex },
            { "participants.username": searchRegex },
            { "participants.email": searchRegex },
            { "participants.role": searchRegex },
          ],
        },
      } as PipelineStage);
    }

    pipeline.push({
      $facet: {
        data: [{ $skip: skip }, { $limit: safeLimit }],
        meta: [{ $count: "totalItems" }],
      },
    });

    const aggregate = await Message.aggregate(pipeline);
    const pageData = aggregate?.[0]?.data || [];
    const totalItems = aggregate?.[0]?.meta?.[0]?.totalItems || 0;

    const conversations = pageData.map((item: any) => ({
      _id: item._id?.toString?.() ?? item._id,
      conversationId: item._id?.toString?.() ?? item._id,
      participantIds: (item.participantIds || []).map((id: any) =>
        id?.toString?.() ?? String(id)
      ),
      participants: Array.isArray(item.participants)
        ? item.participants.map((participant: any) => ({
            _id: participant._id?.toString?.() ?? participant._id,
            name: participant.name,
            username: participant.username,
            avatar: participant.avatar,
            role: participant.role,
            email: participant.email,
          }))
        : [],
      unreadCount: item.unreadCount || 0,
      messageCount: item.messageCount || 0,
      lastMessage: item.lastMessage
        ? serializeMessage({
            ...item.lastMessage,
            _id: item.lastMessage._id,
            sender: item.lastMessage.sender,
            receiver: item.lastMessage.receiver,
          })
        : null,
      lastActivityAt: item.lastActivityAt as Date,
    })) as AdminConversationSummary[];

    return {
      result: conversations,
      pagination: {
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / safeLimit)),
        currentPage: safePage,
        itemsPerPage: safeLimit,
      },
    };
  }

  static async getAdminMessagesBetween(
    userIdA: string,
    userIdB: string,
    limit: number = 50,
    before?: string
  ): Promise<SerializedMessage[]> {
    return this.getMessagesBetween(userIdA, userIdB, limit, before);
  }

  static async getConversationSummary(
    userId: string,
    participantId: string
  ): Promise<ConversationSummary | null> {
    const summaries = await this.getConversationSummaries(userId);
    return summaries.find((summary) => summary._id === participantId) || null;
  }

  static async getMessagesBetween(
    userId: string,
    withUserId: string,
    limit: number = 50,
    before?: string
  ): Promise<SerializedMessage[]> {
    const userObjectId = toObjectId(userId);
    const withUserObjectId = toObjectId(withUserId);

    const query: Record<string, any> = {
      $or: [
        { sender: userObjectId, receiver: withUserObjectId },
        { sender: withUserObjectId, receiver: userObjectId },
      ],
    };

    if (before && Types.ObjectId.isValid(before)) {
      query._id = { $lt: toObjectId(before) };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.max(1, Math.min(limit, 100)))
      .lean();

    return messages.reverse().map((msg) =>
      serializeMessage({
        ...msg,
        _id: msg._id,
        sender: msg.sender,
        receiver: msg.receiver,
      })
    );
  }

  static async markConversationRead(
    userId: string,
    fromUserId: string
  ): Promise<number> {
    const result = await Message.updateMany(
      {
        sender: fromUserId,
        receiver: userId,
        status: { $ne: "read" },
      },
      {
        status: "read",
        readAt: new Date(),
      }
    );
    return result.modifiedCount;
  }

  static async ensureParticipantExists(participantId: string) {
    const participant = await User.findById(participantId)
      .select("_id name username avatar")
      .lean();
    return participant;
  }
}

export type { ConversationSummary };
