"use client";

import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FaArrowDown,
  FaCheckDouble,
  FaCommentDots,
  FaCreditCard,
  FaImage,
  FaPaperclip,
  FaPlayCircle,
  FaRedoAlt,
  FaSearch,
  FaUserCircle,
  FaUsers,
} from "react-icons/fa";
import { IoShieldCheckmarkSharp } from "react-icons/io5";
import { RiTimeLine } from "react-icons/ri";

import AuthGuard from "@/components/AuthGuard";
import Wrapper from "@/components/common/Wrapper";
import { request } from "@/hooks/apiUtils";
import { endpoints } from "@/data/endpoints";
import { useAuth } from "@/context/AuthContext";

dayjs.extend(relativeTime);

type ChatMessageStatus = "sent" | "delivered" | "read" | "pending" | "failed";

interface ChatParticipant {
  _id: string;
  name?: string;
  username?: string;
  avatar?: string;
  role?: string;
  email?: string;
}

interface ChatAttachment {
  url?: string;
  name?: string;
  kind?: string;
  mimeType?: string;
}

interface ChatPayment {
  amount?: number;
  remainingAmount?: number;
  currencySymbol?: string;
  paymentLink?: string;
  title?: string;
  source?: string;
}

interface ChatMessage {
  _id: string;
  text: string;
  messageType: string;
  attachments: ChatAttachment[];
  payment?: ChatPayment | null;
  metadata?: Record<string, any>;
  sender: string | { _id?: string };
  receiver: string | { _id?: string };
  createdAt: string;
  updatedAt: string;
  readAt?: string | null;
  status: ChatMessageStatus;
}

interface ConversationRow {
  _id: string;
  conversationId: string;
  participantIds: string[];
  participants: ChatParticipant[];
  unreadCount: number;
  messageCount: number;
  lastMessage: ChatMessage | null;
  lastActivityAt: string;
}

interface PaginationState {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
}

const CONVERSATIONS_URL =
  endpoints["Admin Chat Inbox"]?.url ?? "api/chat/admin/conversations";
const THREAD_URL =
  endpoints["Admin Chat Thread"]?.url ?? "api/chat/admin/conversations";

const LIST_PAGE_LIMIT = 20;
const THREAD_PAGE_LIMIT = 40;

const apiGet = async <T,>(
  url: string,
  params?: Record<string, string | number | undefined>,
) => {
  const response: any = await request({
    method: "GET",
    url,
    params,
  });
  return (response?.data?.data ?? response?.data ?? response) as T;
};

const cleanText = (value?: string) => (value ?? "").trim();

const getInitials = (value?: string) => {
  const text = cleanText(value);
  if (!text) return "NA";
  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatTime = (value?: string | null) => {
  if (!value) return "--";
  return dayjs(value).format("hh:mm A");
};

const formatRelative = (value?: string | null) => {
  if (!value) return "--";
  return dayjs(value).fromNow();
};

const formatDateLabel = (value?: string | null) => {
  if (!value) return "--";
  const date = dayjs(value);
  const today = dayjs().startOf("day");
  if (date.isSame(today, "day")) return "Today";
  if (date.isSame(today.subtract(1, "day"), "day")) return "Yesterday";
  return date.format("D MMM YYYY");
};

const resolveParticipantLabel = (participant: ChatParticipant) =>
  cleanText(participant.name) ||
  cleanText(participant.username) ||
  cleanText(participant.email) ||
  participant._id ||
  "Unknown";

const resolveMessagePreview = (message?: ChatMessage | null) => {
  if (!message) return "No messages yet";
  const payment = message.payment;
  if (message.messageType === "payment_link" || payment) {
    const amount = payment?.remainingAmount ?? payment?.amount;
    if (amount && amount > 0) {
      return `Payment request for ${payment?.currencySymbol ?? "₹"}${amount}`;
    }
    return payment?.paymentLink ? "Shared payment link" : "Payment message";
  }
  if (message.attachments?.length) {
    if (message.attachments.length === 1) {
      const kind = message.attachments[0]?.kind ?? "file";
      if (kind === "video") return "Shared a video";
      if (kind === "image") return "Shared an image";
      return `Shared ${message.attachments[0]?.name ?? "an attachment"}`;
    }
    return `Shared ${message.attachments.length} attachments`;
  }
  return cleanText(message.text) || "Message";
};

const resolveMessageTypeIcon = (message?: ChatMessage | null) => {
  if (!message) return FaCommentDots;
  if (message.messageType === "payment_link" || message.payment)
    return FaCreditCard;
  if (
    message.attachments?.some(
      (item) => (item.kind ?? "").toLowerCase() === "video",
    )
  ) {
    return FaPlayCircle;
  }
  if (message.attachments?.length) return FaImage;
  return FaCommentDots;
};

const resolveStatusTone = (status?: ChatMessageStatus) => {
  switch (status) {
    case "read":
      return "text-emerald-300 bg-emerald-400/10 border-emerald-400/20";
    case "delivered":
      return "text-cyan-300 bg-cyan-400/10 border-cyan-400/20";
    case "failed":
      return "text-rose-300 bg-rose-400/10 border-rose-400/20";
    case "pending":
      return "text-amber-300 bg-amber-400/10 border-amber-400/20";
    default:
      return "text-white/70 bg-white/5 border-white/10";
  }
};

const mergeById = <T extends { _id: string }>(existing: T[], incoming: T[]) => {
  const map = new Map<string, T>();
  existing.forEach((item) => map.set(item._id, item));
  incoming.forEach((item) => map.set(item._id, item));
  return Array.from(map.values());
};

const groupMessagesByDate = (messages: ChatMessage[]) => {
  const groups: Array<{ label: string; messages: ChatMessage[] }> = [];
  let currentLabel = "";

  messages.forEach((message) => {
    const label = formatDateLabel(message.createdAt);
    if (label !== currentLabel) {
      currentLabel = label;
      groups.push({ label, messages: [message] });
      return;
    }
    groups[groups.length - 1].messages.push(message);
  });

  return groups;
};

const ChatInboxPage = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<ConversationRow | null>(null);
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMoreConversations, setLoadingMoreConversations] =
    useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [conversationError, setConversationError] = useState<string | null>(
    null,
  );
  const [threadError, setThreadError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    totalItems: 0,
    totalPages: 1,
    currentPage: 1,
    itemsPerPage: LIST_PAGE_LIMIT,
  });
  const [threadHasMore, setThreadHasMore] = useState(false);
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const threadScrollRef = useRef<HTMLDivElement | null>(null);
  const selectedConversationRef = useRef<ConversationRow | null>(null);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  const loadConversations = useCallback(
    async (page: number, replace: boolean, query: string) => {
      if (page === 1) {
        setLoadingInitial(true);
      } else {
        setLoadingMoreConversations(true);
      }

      try {
        const payload = await apiGet<{
          result: ConversationRow[];
          pagination: PaginationState;
        }>(CONVERSATIONS_URL, {
          page,
          limit: LIST_PAGE_LIMIT,
          search: query || undefined,
        });

        const result = Array.isArray(payload.result) ? payload.result : [];
        const nextPagination = payload.pagination ?? {
          totalItems: result.length,
          totalPages: 1,
          currentPage: page,
          itemsPerPage: LIST_PAGE_LIMIT,
        };

        setConversations((prev) =>
          replace ? result : mergeById(prev, result),
        );
        setPagination(nextPagination);
        setConversationError(null);

        if (replace) {
          const currentSelected = selectedConversationRef.current;
          const nextSelected =
            currentSelected &&
            result.find((item) => item._id === currentSelected._id);
          const fallback = result[0] ?? null;
          setSelectedConversation(nextSelected ?? fallback);
        }
      } catch (error: any) {
        setConversationError(
          error?.message ?? "Failed to load chat conversations.",
        );
        if (page === 1) {
          setConversations([]);
          setSelectedConversation(null);
        }
      } finally {
        setLoadingInitial(false);
        setLoadingMoreConversations(false);
      }
    },
    [],
  );

  const loadThread = useCallback(
    async (conversation: ConversationRow, reset: boolean, before?: string) => {
      const [userA, userB] = conversation.participantIds;
      if (!userA || !userB) return;

      const threadEl = threadScrollRef.current;
      const previousHeight = threadEl?.scrollHeight ?? 0;
      const previousTop = threadEl?.scrollTop ?? 0;

      if (reset) {
        setLoadingThread(true);
      } else {
        setLoadingOlderMessages(true);
      }

      try {
        const payload = await apiGet<{
          result: ChatMessage[];
          hasMore: boolean;
        }>(`${THREAD_URL}/${userA}/${userB}/messages`, {
          limit: THREAD_PAGE_LIMIT,
          before,
        });

        const incoming = Array.isArray(payload.result) ? payload.result : [];

        setThreadMessages((prev) => {
          if (reset) return incoming;
          return mergeById(incoming, prev);
        });
        setThreadHasMore(Boolean(payload.hasMore));
        setThreadError(null);

        requestAnimationFrame(() => {
          const el = threadScrollRef.current;
          if (!el) return;

          if (reset) {
            el.scrollTop = el.scrollHeight;
            return;
          }

          el.scrollTop = Math.max(
            el.scrollHeight - previousHeight + previousTop,
            0,
          );
        });
      } catch (error: any) {
        setThreadError(error?.message ?? "Failed to load conversation.");
      } finally {
        setLoadingThread(false);
        setLoadingOlderMessages(false);
      }
    },
    [],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setSelectedConversation(null);
    setThreadMessages([]);
    setConversationError(null);
    void loadConversations(1, true, searchQuery);
  }, [loadConversations, searchQuery]);

  useEffect(() => {
    if (!selectedConversation) {
      setThreadMessages([]);
      return;
    }
    setThreadMessages([]);
    setThreadError(null);
    void loadThread(selectedConversation, true);
  }, [loadThread, selectedConversation]);

  const loadMoreConversations = useCallback(() => {
    if (loadingMoreConversations || loadingInitial) return;
    if (pagination.currentPage >= pagination.totalPages) return;
    void loadConversations(pagination.currentPage + 1, false, searchQuery);
  }, [
    loadingMoreConversations,
    loadingInitial,
    pagination.currentPage,
    pagination.totalPages,
    loadConversations,
    searchQuery,
  ]);

  useEffect(() => {
    const el = listScrollRef.current;
    if (!el) return;

    const needsMore =
      el.scrollHeight <= el.clientHeight + 48 &&
      pagination.currentPage < pagination.totalPages &&
      !loadingInitial &&
      !loadingMoreConversations &&
      conversations.length > 0;

    if (needsMore) {
      loadMoreConversations();
    }
  }, [
    conversations.length,
    loadingInitial,
    loadingMoreConversations,
    loadMoreConversations,
    pagination.currentPage,
    pagination.totalPages,
  ]);

  const loadOlderMessages = useCallback(() => {
    if (loadingOlderMessages || !threadHasMore || threadMessages.length === 0) {
      return;
    }
    const oldest = threadMessages[0];
    void loadThread(selectedConversation as ConversationRow, false, oldest._id);
  }, [
    loadThread,
    loadingOlderMessages,
    selectedConversation,
    threadHasMore,
    threadMessages,
  ]);

  const handleConversationScroll = () => {
    const el = listScrollRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 100) {
      loadMoreConversations();
    }
  };

  const handleThreadScroll = () => {
    const el = threadScrollRef.current;
    if (!el) return;
    if (el.scrollTop < 80) {
      loadOlderMessages();
    }
  };

  const handleConversationSelect = (conversation: ConversationRow) => {
    setSelectedConversation(conversation);
  };

  const handleRefresh = () => {
    setThreadMessages([]);
    setSelectedConversation((current) => current);
    void loadConversations(1, true, searchQuery);
    if (selectedConversation) {
      void loadThread(selectedConversation, true);
    }
  };

  const visibleUnread = useMemo(
    () => conversations.filter((item) => item.unreadCount > 0).length,
    [conversations],
  );

  const selectedParticipants = selectedConversation?.participants ?? [];
  const selectedMessagesGrouped = useMemo(
    () => groupMessagesByDate(threadMessages),
    [threadMessages],
  );
  const totalVisibleMessages = threadMessages.length;
  const latestUpdate = selectedConversation?.lastMessage?.createdAt;
  const ownerLabel =
    cleanText(user?.role?.name || user?.role?.roleKey) || "Admin";

  return (
    <AuthGuard>
      <Wrapper>
        <div className="relative overflow-hidden bg-[#07111f] text-white shadow-[0_30px_120px_rgba(3,8,20,0.45)] ring-1 ring-white/10">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -left-24 top-0 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="absolute right-0 top-28 h-72 w-72 rounded-full bg-fuchsia-400/10 blur-3xl" />
            <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 border-b border-white/10 px-4 py-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-200">
                  <IoShieldCheckmarkSharp />
                  Premium admin inbox
                </div>
                <h1 className="text-[28px] font-black tracking-tight md:text-3xl">
                  Chat archive across every role
                </h1>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-white/68 md:text-[14px]">
                  Review all conversations in one place, sorted by the latest
                  activity. Open any thread to inspect the full exchange between
                  both participants, including media, payment requests, delivery
                  state, and read receipts.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <FaRedoAlt />
                  Refresh
                </button>
                <div className="inline-flex items-center gap-2 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-3.5 py-2.5 text-sm font-semibold text-cyan-100">
                  <FaUsers />
                  {ownerLabel}
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Conversations"
                value={pagination.totalItems || conversations.length}
                tone="from-cyan-500/25 to-cyan-400/10"
                icon={<FaCommentDots />}
              />
              <StatCard
                label="Unread threads"
                value={visibleUnread}
                tone="from-fuchsia-500/25 to-fuchsia-400/10"
                icon={<RiTimeLine />}
              />
              <StatCard
                label="Loaded now"
                value={conversations.length}
                tone="from-emerald-500/25 to-emerald-400/10"
                icon={<FaUsers />}
              />
              <StatCard
                label="Open thread"
                value={selectedConversation ? totalVisibleMessages : 0}
                tone="from-amber-500/25 to-amber-400/10"
                icon={<FaPaperclip />}
              />
            </div>
          </div>

          <div className="relative z-10 grid min-h-[74vh] grid-cols-1 xl:grid-cols-[390px_1fr]">
            <aside className="border-b border-white/10 xl:border-b-0 xl:border-r xl:border-white/10">
              <div className="border-b border-white/10 p-4">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <FaSearch className="text-white/55" />
                  <input
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search people, emails, usernames..."
                    className="w-full bg-transparent text-sm outline-none placeholder:text-white/35"
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <Pill label={`${pagination.totalPages} pages`} />
                  <Pill label={`${pagination.itemsPerPage} per page`} />
                  <Pill label={`${visibleUnread} unread`} />
                </div>
              </div>

              <div
                ref={listScrollRef}
                onScroll={handleConversationScroll}
                className="max-h-[72vh] overflow-y-auto px-3 py-3 xl:max-h-[calc(78vh-86px)]"
              >
                {conversationError ? (
                  <FallbackCard
                    title="Unable to load chats"
                    subtitle={conversationError}
                    actionLabel="Retry"
                    action={handleRefresh}
                  />
                ) : null}

                {loadingInitial && conversations.length === 0 ? (
                  <ConversationSkeletonList />
                ) : null}

                <div className="space-y-3">
                  {conversations.map((conversation) => {
                    const isSelected =
                      selectedConversation?._id === conversation._id;
                    return (
                      <ConversationCard
                        key={conversation._id}
                        conversation={conversation}
                        selected={isSelected}
                        onClick={() => handleConversationSelect(conversation)}
                      />
                    );
                  })}
                </div>

                {loadingMoreConversations ? (
                  <div className="flex items-center justify-center py-5 text-sm text-white/55">
                    Loading older conversations...
                  </div>
                ) : null}

                {!loadingInitial &&
                conversations.length > 0 &&
                pagination.currentPage >= pagination.totalPages ? (
                  <div className="py-5 text-center text-xs uppercase tracking-[0.28em] text-white/30">
                    You reached the end
                  </div>
                ) : null}

                {!loadingInitial &&
                conversations.length === 0 &&
                !conversationError ? (
                  <FallbackCard
                    title="No conversations found"
                    subtitle="Try a different search keyword or refresh the inbox."
                    actionLabel="Refresh"
                    action={handleRefresh}
                  />
                ) : null}
              </div>
            </aside>

            <section className="flex min-h-0 flex-col">
              {selectedConversation ? (
                <>
                  <div className="flex flex-col gap-3 border-b border-white/10 p-4 md:flex-row md:items-center md:justify-between md:p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-3">
                        {selectedParticipants
                          .slice(0, 2)
                          .map((participant, index) => (
                            <AvatarBubble
                              key={participant._id || index}
                              participant={participant}
                              overlap={index > 0}
                            />
                          ))}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[18px] font-bold md:text-xl">
                            {selectedParticipants
                              .map(resolveParticipantLabel)
                              .join(" ↔ ")}
                          </h2>
                          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">
                            {selectedConversation.messageCount} msgs
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] text-white/58">
                          Latest activity {formatRelative(latestUpdate)}
                          {selectedConversation.unreadCount > 0
                            ? ` · ${selectedConversation.unreadCount} unread`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <ThreadMetaChip label={formatDateLabel(latestUpdate)} />
                      <ThreadMetaChip
                        label={
                          selectedConversation.lastMessage
                            ? selectedConversation.lastMessage.messageType
                            : "No messages"
                        }
                      />
                      <ThreadMetaChip label="Read-only archive" />
                    </div>
                  </div>

                  <div
                    ref={threadScrollRef}
                    onScroll={handleThreadScroll}
                    className="relative min-h-0 flex-1 overflow-y-auto px-4 py-3 md:py-4"
                  >
                    {threadError ? (
                      <FallbackCard
                        title="Unable to load thread"
                        subtitle={threadError}
                        actionLabel="Retry"
                        action={() => loadThread(selectedConversation, true)}
                      />
                    ) : null}

                    {loadingThread && threadMessages.length === 0 ? (
                      <ThreadSkeleton />
                    ) : null}

                    <div className="space-y-5">
                      {threadHasMore && loadingOlderMessages ? (
                        <div className="flex items-center justify-center text-xs uppercase tracking-[0.28em] text-white/35">
                          Loading older messages...
                        </div>
                      ) : null}

                      {selectedMessagesGrouped.map((group) => (
                        <div key={group.label} className="space-y-3">
                          <div className="sticky top-0 z-10 flex justify-center py-1">
                            <span className="rounded-full border border-white/10 bg-[#081423]/95 px-3 py-1 text-[11px] font-semibold text-white/70 shadow-lg backdrop-blur">
                              {group.label}
                            </span>
                          </div>

                          <div className="space-y-3">
                            {group.messages.map((message) => (
                              <ThreadBubble
                                key={message._id}
                                message={message}
                                participants={selectedParticipants}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {!loadingThread &&
                    threadMessages.length === 0 &&
                    !threadError ? (
                      <div className="flex min-h-[48vh] items-center justify-center">
                        <FallbackCard
                          title="No messages in this thread"
                          subtitle="The conversation is loaded, but there is no history yet."
                          actionLabel="Reload"
                          action={() => loadThread(selectedConversation, true)}
                        />
                      </div>
                    ) : null}
                  </div>
                </>
              ) : (
                <div className="flex min-h-[64vh] items-center justify-center p-4">
                  <div className="max-w-2xl rounded-[28px] border border-white/10 bg-white/5 p-7 text-center backdrop-blur-xl">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-200">
                      <FaCommentDots size={26} />
                    </div>
                    <h2 className="mt-4 text-xl font-black md:text-2xl">
                      Pick a conversation
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-white/65">
                      Select any thread from the inbox to inspect the full
                      exchange between both users. You will see message history,
                      media references, payment requests, delivery state, and
                      the exact timeline of activity.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                      <ThreadMetaChip label="Latest first" />
                      <ThreadMetaChip label="Infinite scroll" />
                      <ThreadMetaChip label="Read-only archive" />
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </Wrapper>
    </AuthGuard>
  );
};

const StatCard = ({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: number;
  tone: string;
  icon: React.ReactNode;
}) => {
  return (
    <div
      className={`rounded-[22px] border border-white/10 bg-gradient-to-br ${tone} p-3.5 shadow-lg`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-white/70">{label}</span>
        <span className="rounded-full bg-white/10 p-1.5 text-white/80">
          {icon}
        </span>
      </div>
      <div className="mt-3 text-[28px] font-black leading-none">{value}</div>
    </div>
  );
};

const Pill = ({ label }: { label: string }) => (
  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
    {label}
  </span>
);

const ThreadMetaChip = ({ label }: { label: string }) => (
  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/70">
    {label}
  </span>
);

const AvatarBubble = ({
  participant,
  overlap,
}: {
  participant: ChatParticipant;
  overlap?: boolean;
}) => {
  const avatar = cleanText(participant.avatar);
  const label = resolveParticipantLabel(participant);
  return (
    <div
      className={`flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/10 ${overlap ? "ring-2 ring-[#07111f]" : ""}`}
      title={label}
    >
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatar} alt={label} className="h-full w-full object-cover" />
      ) : (
        <span className="text-sm font-black text-white/80">
          {getInitials(label)}
        </span>
      )}
    </div>
  );
};

const ConversationCard = ({
  conversation,
  selected,
  onClick,
}: {
  conversation: ConversationRow;
  selected: boolean;
  onClick: () => void;
}) => {
  const participants = conversation.participants;
  const lastMessage = conversation.lastMessage;
  const preview = resolveMessagePreview(lastMessage);
  const MessageIcon = resolveMessageTypeIcon(lastMessage);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-[24px] border p-4 text-left transition ${
        selected
          ? "border-cyan-400/30 bg-cyan-400/10 shadow-[0_12px_50px_rgba(34,211,238,0.12)]"
          : "border-white/10 bg-white/5 hover:bg-white/7"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex -space-x-2">
          {participants.slice(0, 2).map((participant, index) => (
            <AvatarBubble
              key={participant._id || index}
              participant={participant}
              overlap={index > 0}
            />
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold">
                {participants.map(resolveParticipantLabel).join(" ↔ ")}
              </p>
              <p className="mt-1 truncate text-xs text-white/52">
                {participants
                  .map((participant) => participant.role || "user")
                  .join(" • ")}
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/65">
              {formatRelative(conversation.lastActivityAt)}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2 text-sm text-white/70">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/7 text-cyan-200">
              <MessageIcon size={14} />
            </span>
            <p className="line-clamp-2">{preview}</p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {lastMessage?.messageType ? (
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">
                {lastMessage.messageType}
              </span>
            ) : null}
            {conversation.unreadCount > 0 ? (
              <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                {conversation.unreadCount} unread
              </span>
            ) : (
              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
                Synced
              </span>
            )}
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/50">
              {conversation.messageCount} msgs
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};

const ThreadBubble = ({
  message,
  participants,
}: {
  message: ChatMessage;
  participants: ChatParticipant[];
}) => {
  const senderId =
    typeof message.sender === "string"
      ? message.sender
      : (message.sender?._id ?? "");
  const sender =
    participants.find((participant) => participant._id === senderId) ?? null;
  const senderLabel = sender
    ? resolveParticipantLabel(sender)
    : senderId || "Unknown";
  const receiverId =
    typeof message.receiver === "string"
      ? message.receiver
      : (message.receiver?._id ?? "");
  const receiver =
    participants.find((participant) => participant._id === receiverId) ?? null;
  const receiverLabel = receiver
    ? resolveParticipantLabel(receiver)
    : receiverId || "Unknown";
  const hasMedia = message.attachments?.length > 0;

  return (
    <div className="flex gap-3 rounded-[26px] border border-white/10 bg-white/5 p-4 shadow-[0_10px_40px_rgba(0,0,0,0.12)] backdrop-blur-md">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/10">
        {cleanText(sender?.avatar) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={sender?.avatar}
            alt={sender?.name || sender?.username || "Participant"}
            className="h-full w-full object-cover"
          />
        ) : (
          <FaUserCircle className="text-2xl text-white/75" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-white">
            {resolveParticipantLabel(sender || { _id: senderId })}
          </p>
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/48">
            {sender?.role || "user"}
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-white/40">
            {formatTime(message.createdAt)}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] ${resolveStatusTone(message.status)}`}
          >
            {message.status}
          </span>
        </div>

        {message.text ? (
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-white/80">
            {message.text}
          </p>
        ) : null}

        {hasMedia ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.attachments.map((attachment, index) => (
              <span
                key={`${attachment.url ?? attachment.name ?? "asset"}-${index}`}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/72"
              >
                <FaPaperclip className="text-white/55" />
                {attachment.name || attachment.kind || "Attachment"}
              </span>
            ))}
          </div>
        ) : null}

        {message.payment ? (
          <div className="mt-3 rounded-[20px] border border-cyan-400/15 bg-cyan-400/10 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-cyan-100">
                  {message.payment.title || "Payment request"}
                </p>
                <p className="mt-1 text-xs text-cyan-100/70">
                  {message.payment.source || "manual"}
                </p>
              </div>
              <span className="rounded-full border border-cyan-400/20 bg-cyan-400/15 px-3 py-1 text-xs font-bold text-cyan-50">
                {message.payment.currencySymbol || "₹"}
                {message.payment.remainingAmount ?? message.payment.amount ?? 0}
              </span>
            </div>
          </div>
        ) : null}

        <div className="mt-3 flex items-center gap-2 text-xs text-white/45">
          <FaArrowDown className="rotate-180" />
          <span>
            From {senderLabel} to {receiverLabel} · {message.messageType}
          </span>
          {message.readAt ? (
            <span className="inline-flex items-center gap-1 text-emerald-200">
              <FaCheckDouble />
              Read {formatTime(message.readAt)}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
};

const ConversationSkeletonList = () => (
  <div className="space-y-3">
    {Array.from({ length: 5 }).map((_, index) => (
      <div
        key={index}
        className="rounded-[24px] border border-white/10 bg-white/5 p-4"
      >
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 rounded-full bg-white/10" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 rounded-full bg-white/10" />
            <div className="h-3 w-1/2 rounded-full bg-white/10" />
            <div className="h-3 w-full rounded-full bg-white/10" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

const ThreadSkeleton = () => (
  <div className="space-y-4">
    {Array.from({ length: 4 }).map((_, index) => (
      <div
        key={index}
        className="rounded-[26px] border border-white/10 bg-white/5 p-4"
      >
        <div className="h-4 w-48 rounded-full bg-white/10" />
        <div className="mt-3 h-3 w-full rounded-full bg-white/10" />
        <div className="mt-2 h-3 w-4/5 rounded-full bg-white/10" />
      </div>
    ))}
  </div>
);

const FallbackCard = ({
  title,
  subtitle,
  actionLabel,
  action,
}: {
  title: string;
  subtitle: string;
  actionLabel: string;
  action: () => void;
}) => {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/5 p-4 text-center backdrop-blur">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-white/75">
        <FaCommentDots size={22} />
      </div>
      <h3 className="mt-4 text-lg font-bold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-white/60">{subtitle}</p>
      <button
        type="button"
        onClick={action}
        className="mt-5 inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
      >
        <FaRedoAlt />
        {actionLabel}
      </button>
    </div>
  );
};

export default ChatInboxPage;
