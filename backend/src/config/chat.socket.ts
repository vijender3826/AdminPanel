import { Types } from "mongoose";
import { Server, Socket } from "socket.io";
import {
  ChatMessagePayload,
  ChatMessageType,
  Message,
} from "../modals/message.model";
import { ChatService, SerializedMessage } from "../services/chat.service";
import { NotificationType } from "../modals/notification.model";
import { NotificationService, UserRole } from "../services/notification.service";
import { User } from "../modals/user.model";
import Influencer from "../modals/influencer.model";
import Videographer from "../modals/videographer.model";
import Brand from "../modals/brand.model";

// ==================== TYPES & INTERFACES ====================
interface SocketData {
  socket: Socket;
  userId: string;
  socketId: string;
  connectedAt: Date;
  lastActivity: Date;
}

interface ChatMetrics {
  activeUsers: number;
  messagesSent: number;
  messagesRead: number;
  totalMessages: number;
  peakConnections: number;
  messagesDelivered: number;
}

interface RateLimitConfig {
  windowMs: number;
  maxMessages: number;
}

// ==================== ID RESOLUTION HELPER ====================
/**
 * Resolve role ID (influencer/videographer/brand) to user ID
 * If the ID is already a user ID, returns it as-is
 */
async function resolveToUserId(id: string): Promise<string | null> {
  if (!id || !Types.ObjectId.isValid(id)) {
    return null;
  }

  try {
    // Check if it's already a user
    const user = await User.findById(id).select("_id").lean();
    if (user) {
      return id;
    }

    // Check if it's an influencer profile
    const influencer = (await Influencer.findById(id).select("userId").lean()) as any;
    if (influencer && influencer.userId) {
      return influencer.userId.toString();
    }

    // Check if it's a videographer profile
    const videographer = (await Videographer.findById(id).select("userId").lean()) as any;
    if (videographer && videographer.userId) {
      return videographer.userId.toString();
    }

    // Check if it's a brand profile
    const brand = (await Brand.findById(id).select("userId").lean()) as any;
    if (brand && brand.userId) {
      return brand.userId.toString();
    }

    return null;
  } catch (error) {
    ChatLogger.error(`Failed to resolve ID ${id}`, error);
    return null;
  }
}

const normalizeChatNotificationRole = (role?: unknown): UserRole => {
  const normalized = String(role ?? "").trim().toLowerCase();
  switch (normalized) {
    case "general_user":
    case "general-user":
    case "general user":
    case "user":
      return UserRole.GENERAL_USER;
    case "brand":
      return UserRole.BRAND;
    case "influencer":
      return UserRole.INFLUENCER;
    case "videographer":
      return UserRole.VIDEOGRAPHER;
    case "admin":
      return UserRole.ADMIN;
    default:
      return UserRole.GENERAL_USER;
  }
};

// ==================== ADVANCED SOCKET MANAGER ====================
class AdvancedSocketManager {
  private sockets = new Map<string, Map<string, SocketData>>();
  private pendingQueue = new Map<string, SerializedMessage[]>();
  private typingUsers = new Map<string, Set<string>>();
  private messageRateLimit = new Map<string, number[]>();
  private metrics: ChatMetrics = {
    activeUsers: 0,
    messagesSent: 0,
    messagesRead: 0,
    totalMessages: 0,
    peakConnections: 0,
    messagesDelivered: 0,
  };

  private rateLimitConfig: RateLimitConfig = {
    maxMessages: 50,
    windowMs: 60000, // 1 minute
  };

  // Track user connection
  addUser(userId: string, socket: Socket): void {
    if (!this.sockets.has(userId)) {
      this.sockets.set(userId, new Map());
    }

    const userSockets = this.sockets.get(userId)!;
    userSockets.set(socket.id, {
      socket,
      userId,
      socketId: socket.id,
      connectedAt: new Date(),
      lastActivity: new Date(),
    });

    this.metrics.activeUsers = this.sockets.size;
    const totalConnections = this.getTotalConnections();
    if (totalConnections > this.metrics.peakConnections) {
      this.metrics.peakConnections = totalConnections;
    }

    console.log(
      `🔌 User ${userId} connected | Active users: ${this.sockets.size} | Connections: ${totalConnections}`
    );
  }

  // Remove user connection
  removeUser(userId: string, socketId: string): void {
    const userSockets = this.sockets.get(userId);
    if (!userSockets) {
      return;
    }

    const socketData = userSockets.get(socketId);
    if (socketData) {
      const sessionDuration = Date.now() - socketData.connectedAt.getTime();
      console.log(
        `⚡ User ${userId} disconnected (socket ${socketId}) | Session: ${(
          sessionDuration / 1000
        ).toFixed(0)}s`
      );
    }

    userSockets.delete(socketId);

    if (userSockets.size === 0) {
      this.sockets.delete(userId);
      this.typingUsers.delete(userId);
      this.messageRateLimit.delete(userId);
    }

    this.metrics.activeUsers = this.sockets.size;
  }

  // Get socket by user ID
  getSocket(userId: string): Socket | undefined {
    const sockets = this.sockets.get(userId);
    if (!sockets || sockets.size === 0) return undefined;
    const first = sockets.values().next();
    return first.done ? undefined : first.value.socket;
  }

  getSockets(userId: string): Socket[] {
    const sockets = this.sockets.get(userId);
    if (!sockets) return [];
    return Array.from(sockets.values()).map((data) => data.socket);
  }

  // Check if user is online
  isOnline(userId: string): boolean {
    const sockets = this.sockets.get(userId);
    return !!sockets && sockets.size > 0;
  }

  // Get all online users
  getOnlineUsers(): string[] {
    return Array.from(this.sockets.keys());
  }

  // Update last activity
  updateActivity(userId: string, socketId?: string): void {
    const userSockets = this.sockets.get(userId);
    if (!userSockets) return;

    if (socketId) {
      const socketData = userSockets.get(socketId);
      if (socketData) {
        socketData.lastActivity = new Date();
      }
      return;
    }

    userSockets.forEach((data) => {
      data.lastActivity = new Date();
    });
  }

  // Rate limiting check
  checkRateLimit(userId: string): boolean {
    const now = Date.now();
    const userTimestamps = this.messageRateLimit.get(userId) || [];

    // Remove timestamps outside the window
    const validTimestamps = userTimestamps.filter(
      (ts) => now - ts < this.rateLimitConfig.windowMs
    );

    if (validTimestamps.length >= this.rateLimitConfig.maxMessages) {
      return false; // Rate limit exceeded
    }

    validTimestamps.push(now);
    this.messageRateLimit.set(userId, validTimestamps);
    return true;
  }

  // Queue management
  queueMessage(receiverId: string, msg: SerializedMessage): void {
    if (!this.pendingQueue.has(receiverId)) {
      this.pendingQueue.set(receiverId, []);
    }
    this.pendingQueue.get(receiverId)?.push(msg);
    console.log(
      `📬 Queued message for ${receiverId} | Queue size: ${
        this.pendingQueue.get(receiverId)?.length
      }`
    );
  }

  // Flush pending messages
  flushPendingMessages(userId: string, socket: Socket): void {
    const pending = this.pendingQueue.get(userId);
    if (pending && pending.length > 0) {
      console.log(`📨 Flushing ${pending.length} messages for ${userId}`);
      pending.forEach((msg, idx) => {
        setTimeout(() => {
          Message.findByIdAndUpdate(msg._id, {
            status: "delivered",
            updatedAt: new Date(),
          })
            .then(() => {
              socketManager.incrementMessagesDelivered();
              if (msg.senderId) {
                socketManager.emitToUser(msg.senderId, "chat:message:status", {
                  messageId: msg._id,
                  clientMessageId: msg.clientMessageId,
                  receiverId: userId,
                  status: "delivered",
                  updatedAt: new Date().toISOString(),
                });
              }
            })
            .catch((error) =>
              ChatLogger.error(
                `Failed to set message ${msg._id} to delivered during flush`,
                error
              )
            );
          socket.emit("chat:incoming", { ...msg, status: "delivered" });
        }, idx * 10);
      });
      this.pendingQueue.delete(userId);
    }
  }

  // Typing indicators
  setTyping(userId: string, to: string): void {
    if (!this.typingUsers.has(to)) {
      this.typingUsers.set(to, new Set());
    }
    this.typingUsers.get(to)?.add(userId);
  }

  removeTyping(userId: string, to: string): void {
    this.typingUsers.get(to)?.delete(userId);
  }

  getTypingUsers(userId: string): string[] {
    return Array.from(this.typingUsers.get(userId) || []);
  }

  // Metrics
  incrementMessagesSent(): void {
    this.metrics.totalMessages++;
    this.metrics.messagesSent++;
  }

  incrementMessagesDelivered(): void {
    this.metrics.messagesDelivered++;
  }

  incrementMessagesRead(): void {
    this.metrics.messagesRead++;
  }

  getMetrics(): ChatMetrics {
    return { ...this.metrics };
  }

  // Broadcast to all users
  broadcast(event: string, data: any, excludeUserId?: string): void {
    this.sockets.forEach((socketMap, userId) => {
      if (userId !== excludeUserId) {
        socketMap.forEach((socketData) => {
          socketData.socket.emit(event, data);
        });
      }
    });
  }

  // Get connection info
  getConnectionInfo(userId: string): SocketData[] {
    const sockets = this.sockets.get(userId);
    return sockets ? Array.from(sockets.values()) : [];
  }

  emitToUser(
    userId: string,
    event: string,
    data: any,
    options?: { excludeSocketId?: string }
  ) {
    const sockets = this.sockets.get(userId);
    if (!sockets) return;
    sockets.forEach((socketData, socketId) => {
      if (options?.excludeSocketId && options.excludeSocketId === socketId) {
        return;
      }
      socketData.socket.emit(event, data);
    });
  }

  private getTotalConnections(): number {
    let total = 0;
    this.sockets.forEach((socketMap) => {
      total += socketMap.size;
    });
    return total;
  }
}

// ==================== VALIDATION & SANITIZATION ====================
class MessageValidator {
  private static readonly MAX_TEXT_LENGTH = 5000;
  private static readonly MIN_TEXT_LENGTH = 1;

  static validateMessage(payload: ChatMessagePayload): { valid: boolean; error?: string } {
    const trimmed = (payload?.text ?? "").toString().trim();
    const hasAttachments = Array.isArray(payload?.attachments) && payload.attachments.length > 0;
    const hasPayment = !!payload?.payment?.paymentLink || !!payload?.payment?.amount || !!payload?.payment?.remainingAmount;

    if (!trimmed && !hasAttachments && !hasPayment) {
      return { valid: false, error: "Message cannot be empty" };
    }

    if (trimmed.length > this.MAX_TEXT_LENGTH) {
      return {
        valid: false,
        error: `Message too long (max ${this.MAX_TEXT_LENGTH} characters)`,
      };
    }

    return { valid: true };
  }

  static sanitizeText(text: string): string {
    return text.trim().substring(0, this.MAX_TEXT_LENGTH);
  }

  static validateUserId(userId: string): any {
    return (
      typeof userId === "string" &&
      (userId.length === 24 || userId.length === 12) &&
      Types.ObjectId.isValid(userId)
    );
  }
}

// ==================== ERROR HANDLER ====================
class ChatErrorHandler {
  static handle(socket: Socket, error: any, context: string): void {
    console.log(`❌ Error in ${context}:`, error);

    const errorMessage = error?.message || "An error occurred";
    socket.emit("chat:error", {
      context,
      message: errorMessage,
      timestamp: new Date().toISOString(),
    });
  }

  static validationError(socket: Socket, message: string): void {
    socket.emit("chat:error", {
      context: "validation",
      message,
      timestamp: new Date().toISOString(),
    });
  }

  static rateLimitError(socket: Socket): void {
    socket.emit("chat:error", {
      context: "rate_limit",
      message: "Too many messages. Please slow down.",
      timestamp: new Date().toISOString(),
    });
  }
}

// ==================== LOGGER ====================
class ChatLogger {
  private static log(level: string, message: string, data?: any): void {
    const timestamp = new Date().toISOString();
    const logData = data ? JSON.stringify(data) : "";
    console.log(`[${timestamp}] [${level}] ${message} ${logData}`);
  }

  static info(message: string, data?: any): void {
    this.log("INFO", message, data);
  }

  static error(message: string, data?: any): void {
    this.log("ERROR", message, data);
  }

  static warn(message: string, data?: any): void {
    this.log("WARN", message, data);
  }

  static debug(message: string, data?: any): void {
    if (process.env.NODE_ENV === "development") {
      this.log("DEBUG", message, data);
    }
  }
}

// ==================== MAIN HANDLER ====================
const socketManager = new AdvancedSocketManager();

export function registerChatHandlers(io: Server, socket: Socket) {
  const userId = (socket as any).user._id.toString();

  // Add user to socket manager
  socketManager.addUser(userId, socket);
  socketManager.updateActivity(userId, socket.id);

  // Flush pending messages
  socketManager.flushPendingMessages(userId, socket);

  // Send welcome message with connection info
  socket.emit("chat:connected", {
    userId,
    connectedAt: new Date().toISOString(),
    onlineUsers: socketManager.getOnlineUsers().length,
    pendingMessages: 0,
  });

  void ChatService.getConversationSummaries(userId)
    .then((conversations) => {
      socket.emit("chat:conversations:result", {
        conversations,
        timestamp: new Date().toISOString(),
      });
    })
    .catch((error) => {
      ChatLogger.error("Failed to preload conversations", error);
    });

  socket.on("chat:conversations", async () => {
    try {
      socketManager.updateActivity(userId, socket.id);
      const conversations = await ChatService.getConversationSummaries(userId);
      socket.emit("chat:conversations:result", {
        conversations,
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      ChatErrorHandler.handle(socket, e, "chat:conversations");
    }
  });

  // ==================== SEND MESSAGE ====================
  socket.on("chat:send", async (payload: any) => {
    try {
      socketManager.updateActivity(userId, socket.id);

      let receiverId =
        payload?.receiverId || payload?.receiver_id || payload?.to;

      // Resolve role ID to user ID if needed
      const resolvedReceiverId = await resolveToUserId(receiverId);
      if (!resolvedReceiverId) {
        ChatErrorHandler.validationError(socket, "Invalid or non-existent receiver ID");
        return;
      }
      receiverId = resolvedReceiverId;

      const incomingText = payload?.text ?? payload?.message ?? "";
      const attachments = Array.isArray(payload?.attachments)
        ? payload.attachments
        : [];
      const payment = payload?.payment || null;
      const metadata = payload?.metadata || {};
      const messageType: ChatMessageType =
        payload?.messageType ||
        payload?.type ||
        (payment?.paymentLink
          ? "payment_link"
          : attachments.some((file: any) =>
              String(file?.mimeType || file?.mimetype || "").startsWith("video/"),
            )
          ? "video"
          : attachments.length > 0
          ? "image"
          : "text");

      // Rate limiting
      if (!socketManager.checkRateLimit(userId)) {
        ChatErrorHandler.rateLimitError(socket);
        return;
      }

      // Validation
      if (!receiverId || !MessageValidator.validateUserId(receiverId)) {
        ChatErrorHandler.validationError(socket, "Invalid receiver ID");
        return;
      }

      const validation = MessageValidator.validateMessage({
        text: incomingText,
        attachments,
        payment,
      });
      if (!validation.valid) {
        ChatErrorHandler.validationError(socket, validation.error!);
        return;
      }

      if (userId === receiverId) {
        ChatErrorHandler.validationError(socket, "Cannot message yourself");
        return;
      }

      // Check receiver exists
      const receiver = await ChatService.ensureParticipantExists(receiverId);
      if (!receiver) {
        ChatErrorHandler.validationError(socket, "Receiver not found");
        return;
      }

      // Sanitize and create message
      const sanitizedText = MessageValidator.sanitizeText(incomingText);
      let message = await ChatService.createMessage(userId, receiverId, {
        text: sanitizedText,
        messageType,
        attachments,
        payment,
        metadata,
      });
      socketManager.incrementMessagesSent();

      // Deliver or queue message
      if (socketManager.isOnline(receiverId)) {
        await Message.findByIdAndUpdate(message._id, {
          status: "delivered",
          updatedAt: new Date(),
        }).catch((error) =>
          ChatLogger.error(
            "Failed to update message status to delivered",
            error
          )
        );
        message = { ...message, status: "delivered" };
        socketManager.emitToUser(receiverId, "chat:incoming", message);
        socket.emit("chat:message:status", {
          messageId: message._id,
          clientMessageId: message.clientMessageId,
          receiverId,
          status: "delivered",
          updatedAt: new Date().toISOString(),
        });
        socketManager.incrementMessagesDelivered();
        ChatLogger.info(`Message delivered: ${userId} → ${receiverId}`);
      } else {
        socketManager.queueMessage(receiverId, message);
        ChatLogger.info(`Message queued: ${userId} → ${receiverId}`);
      }

      const [senderUser, receiverUser] = await Promise.all([
        User.findById(userId)
          .select("firstName lastName username avatar role")
          .lean(),
        User.findById(receiverId)
          .select("firstName lastName username avatar role")
          .lean(),
      ]);
      if (!socketManager.isOnline(receiverId)) {
        const preview =
          sanitizedText ||
          (messageType === "payment_link"
            ? "shared a payment link"
            : attachments.length > 0
            ? "shared media"
            : "sent a message");

        await NotificationService.send(
          {
            type: NotificationType.MESSAGE_RECEIVED,
            title:
              [senderUser?.firstName, senderUser?.lastName]
                .filter(Boolean)
                .join(" ")
                .trim() ||
              senderUser?.username ||
              "New message",
            message: preview.slice(0, 140),
            toUserId: receiverId,
            toRole: normalizeChatNotificationRole(receiverUser?.role),
            fromUser: {
              _id: userId,
              role: normalizeChatNotificationRole(senderUser?.role),
            },
            data: {
              chatParticipantId: userId,
              chatMessageId: message._id,
              chatMessageType: messageType,
              openScreen: "chat",
            },
          },
          {
            _id: userId,
            role: normalizeChatNotificationRole(senderUser?.role),
          },
        ).catch((error) =>
          ChatLogger.warn("Failed to send chat push notification", error),
        );
      }

      // Confirm to sender
      socket.emit("chat:sent", message);

      // Stop typing indicator
      socketManager.removeTyping(userId, receiverId);
      socketManager.emitToUser(receiverId, "chat:stop-typing", {
        from: userId,
      });

      const [senderSummary, receiverSummary] = await Promise.all([
        ChatService.getConversationSummary(userId, receiverId),
        ChatService.getConversationSummary(receiverId, userId),
      ]);

      if (senderSummary) {
        socket.emit("chat:conversation:update", {
          conversation: senderSummary,
          timestamp: new Date().toISOString(),
        });
      }

      if (receiverSummary) {
        socketManager.emitToUser(receiverId, "chat:conversation:update", {
          conversation: receiverSummary,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (e) {
      ChatErrorHandler.handle(socket, e, "chat:send");
    }
  });

  // ==================== GET CONVERSATION HISTORY ====================
  socket.on("chat:history", async ({ withUserId, limit = 50, before }) => {
    try {
      socketManager.updateActivity(userId, socket.id);

      // Resolve role ID to user ID if needed
      const resolvedWithUserId = await resolveToUserId(withUserId);
      if (!resolvedWithUserId) {
        ChatErrorHandler.validationError(socket, "Invalid or non-existent user ID");
        return;
      }

      const numericLimit = Number(limit) || 50;
      const safeLimit = Math.min(Math.max(numericLimit, 1), 100);

      const messages = await ChatService.getMessagesBetween(
        userId,
        resolvedWithUserId,
        safeLimit,
        before
      );

      socket.emit("chat:history:result", {
        messages,
        hasMore: messages.length === safeLimit,
        count: messages.length,
        withUserId: resolvedWithUserId,
        timestamp: new Date().toISOString(),
      });

      ChatLogger.debug(
        `History fetched: ${userId} ↔ ${resolvedWithUserId} (${messages.length} messages)`
      );
    } catch (e) {
      ChatErrorHandler.handle(socket, e, "chat:history");
    }
  });

  // ==================== MARK AS READ ====================
  socket.on("chat:read", async (payload: any) => {
    try {
      socketManager.updateActivity(userId, socket.id);

      let senderId =
        payload?.senderId || payload?.sender_id || payload?.fromUserId;

      // Resolve role ID to user ID if needed
      const resolvedSenderId = await resolveToUserId(senderId);
      if (!resolvedSenderId) {
        ChatErrorHandler.validationError(socket, "Invalid or non-existent sender ID");
        return;
      }
      senderId = resolvedSenderId;

      const modifiedCount = await ChatService.markConversationRead(
        userId,
        senderId
      );

      socketManager.incrementMessagesRead();

      // Notify sender
      socketManager.emitToUser(senderId, "chat:read:update", {
        readBy: userId,
        participantId: userId,
        status: "read",
        count: modifiedCount,
        timestamp: new Date().toISOString(),
      });

      socket.emit("chat:read:ack", {
        readBy: userId,
        count: modifiedCount,
        timestamp: new Date().toISOString(),
      });

      ChatLogger.debug(
        `Messages marked read: ${senderId} → ${userId} (${modifiedCount})`
      );

      const [readerSummary, senderSummary] = await Promise.all([
        ChatService.getConversationSummary(userId, senderId),
        ChatService.getConversationSummary(senderId, userId),
      ]);

      if (readerSummary) {
        socket.emit("chat:conversation:update", {
          conversation: readerSummary,
          timestamp: new Date().toISOString(),
        });
      }

      if (senderSummary) {
        socketManager.emitToUser(senderId, "chat:conversation:update", {
          conversation: senderSummary,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (e) {
      ChatErrorHandler.handle(socket, e, "chat:read");
    }
  });

  // ==================== TYPING INDICATORS ====================
  socket.on("chat:typing", async ({ to }) => {
    try {
      socketManager.updateActivity(userId, socket.id);

      // Resolve role ID to user ID if needed
      const resolvedTo = await resolveToUserId(to);
      if (!resolvedTo) {
        return;
      }

      socketManager.setTyping(userId, resolvedTo);
      socketManager.emitToUser(resolvedTo, "chat:typing", {
        from: userId,
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      ChatLogger.error("Typing indicator error", e);
    }
  });

  socket.on("chat:stop-typing", async ({ to }) => {
    try {
      socketManager.updateActivity(userId, socket.id);

      // Resolve role ID to user ID if needed
      const resolvedTo = await resolveToUserId(to);
      if (!resolvedTo) {
        return;
      }

      socketManager.removeTyping(userId, resolvedTo);
      socketManager.emitToUser(resolvedTo, "chat:stop-typing", {
        from: userId,
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      ChatLogger.error("Stop typing error", e);
    }
  });

  // ==================== ONLINE STATUS ====================
  socket.on("chat:online-status", async ({ userIds }) => {
    try {
      socketManager.updateActivity(userId, socket.id);

      if (!Array.isArray(userIds)) {
        ChatErrorHandler.validationError(socket, "User IDs must be an array");
        return;
      }

      const status: Record<string, boolean> = {};
      
      // Resolve all IDs and check online status
      for (const id of userIds) {
        const resolvedId = await resolveToUserId(id);
        if (resolvedId) {
          status[id] = socketManager.isOnline(resolvedId);
        }
      }

      socket.emit("chat:online-status:result", {
        status,
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      ChatErrorHandler.handle(socket, e, "chat:online-status");
    }
  });

  // ==================== GET METRICS (Admin/Debug) ====================
  socket.on("chat:metrics", () => {
    try {
      // Only allow if user has admin role
      const user = (socket as any).user;
      if (user?.role === "admin") {
        socket.emit("chat:metrics:result", {
          ...socketManager.getMetrics(),
          timestamp: new Date().toISOString(),
        });
      }
    } catch (e) {
      ChatLogger.error("Metrics error", e);
    }
  });

  // ==================== GET UNREAD COUNT ====================
  socket.on("chat:unread-count", async ({ fromUserId }) => {
    try {
      socketManager.updateActivity(userId, socket.id);

      const query: any = {
        receiver: userId,
        status: { $ne: "read" },
      };

      if (fromUserId && MessageValidator.validateUserId(fromUserId)) {
        query.sender = fromUserId;
      }

      const count = await Message.countDocuments(query);

      socket.emit("chat:unread-count:result", {
        count,
        fromUserId: fromUserId || "all",
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      ChatErrorHandler.handle(socket, e, "chat:unread-count");
    }
  });

  // ==================== DELETE MESSAGE ====================
  socket.on("chat:delete", async ({ messageId }) => {
    try {
      socketManager.updateActivity(userId, socket.id);

      if (!messageId || !MessageValidator.validateUserId(messageId)) {
        ChatErrorHandler.validationError(socket, "Invalid message ID");
        return;
      }

      const message = await Message.findOne({
        _id: messageId,
        sender: userId,
      });

      if (!message) {
        ChatErrorHandler.validationError(
          socket,
          "Message not found or unauthorized"
        );
        return;
      }

      await Message.deleteOne({ _id: messageId, sender: userId });
      socket.emit("chat:delete:ack", {
        messageId,
        timestamp: new Date().toISOString(),
      });

      // Notify receiver
      const receiverSocket = socketManager.getSocket(
        message.receiver.toString()
      );
      receiverSocket?.emit("chat:message-deleted", {
        messageId,
        timestamp: new Date().toISOString(),
      });

      socket.emit("chat:conversation:update", {
        conversationId: message.receiver.toString(),
        timestamp: new Date().toISOString(),
      });
      receiverSocket?.emit("chat:conversation:update", {
        conversationId: message.sender.toString(),
        timestamp: new Date().toISOString(),
      });

      ChatLogger.info(`Message deleted: ${messageId} by ${userId}`);
    } catch (e) {
      ChatErrorHandler.handle(socket, e, "chat:delete");
    }
  });

  // ==================== DISCONNECT ====================
  socket.on("disconnect", () => {
    socketManager.removeUser(userId, socket.id);

    // Broadcast offline status to relevant users (optional)
    // You could implement presence system here
  });

  // ==================== ERROR HANDLING ====================
  socket.on("error", (error) => {
    ChatLogger.error(`Socket error for user ${userId}`, error);
  });
}

// ==================== EXPORTS ====================
export { socketManager, ChatLogger, MessageValidator };
export default registerChatHandlers;
