"use client";

import dayjs from "dayjs";
import { toast } from "react-toastify";
import { io, Socket } from "socket.io-client";
import { Fetch, Post } from "@/hooks/apiUtils";
import { useAuth } from "@/context/AuthContext";
import Loader from "@/components/common/Loader";
import relativeTime from "dayjs/plugin/relativeTime";
import { IoIosArrowDropdownCircle } from "react-icons/io";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

dayjs.extend(relativeTime);

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  process.env.NEXT_PUBLIC_BASE_URL ||
  "http://localhost:8080";

const SUPPORT_SOCKET_OPTIONS = {
  transports: ["websocket", "polling"],
  withCredentials: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
};

const ticketStatuses = [
  { label: "Closed", value: "closed" },
  { label: "On Hold", value: "on_hold" },
  { label: "Resolved", value: "resolved" },
  { label: "In Progress", value: "in_progress" },
];

const statusToneMap: Record<string, string> = {
  closed: "bg-rose-50 text-rose-700 border border-rose-200",
  in_progress: "bg-sky-50 text-sky-700 border border-sky-200",
  on_hold: "bg-amber-50 text-amber-700 border border-amber-200",
  resolved: "bg-emerald-50 text-emerald-700 border border-emerald-200",
};

const getStatusTone = (status?: string) => {
  const key = (status ?? "").toLowerCase();
  return (
    statusToneMap[key] ?? "bg-slate-100 text-slate-700 border border-slate-200"
  );
};

const formatStatusLabel = (value?: string) =>
  value
    ? value
        .split("_")
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ")
    : "Unknown";

const EditHelpDeskUser = (props: any) => {
  const initialTicket = props?.data ?? null;
  const socketRef = useRef<Socket | null>(null);

  const { user } = useAuth();
  const userRole: string = user?.role?.name ?? "";
  const normalizedRole = userRole.toLowerCase();
  const isAgentContext = useMemo(
    () => ["admin", "agent"].includes(normalizedRole),
    [normalizedRole]
  );
  const isUserContext = useMemo(
    () => ["user"].includes(normalizedRole),
    [normalizedRole]
  );

  const [data, setData] = useState<any>(initialTicket);
  const [loading, setLoading] = useState(!initialTicket);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);

  const [localState, setLocalState] = useState({
    action: "commented",
    ticketId: initialTicket?._id ?? "",
    agentId: initialTicket?.assignee?._id ?? "",
    userId: initialTicket?.requester?._id ?? "",
  });
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [assigning, setAssigning] = useState(false);

  const [message, setMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [interaction, setInteraction] = useState<any[]>(
    initialTicket?.interactions ?? []
  );

  const agentDisplayName = useMemo(
    () =>
      data?.assignee?.name ??
      data?.assignee?.fullName ??
      data?.assignee?.username ??
      "Support Agent",
    [data?.assignee]
  );

  const requesterDisplayName = useMemo(
    () =>
      data?.requester?.fullName ??
      data?.requester?.name ??
      data?.requester?.email ??
      "Customer",
    [data?.requester]
  );

  const senderId = useMemo(
    () =>
      isUserContext
        ? data?.requester?._id ?? localState.userId
        : data?.assignee?._id ?? localState.agentId,
    [
      data?.requester?._id,
      data?.assignee?._id,
      localState.agentId,
      localState.userId,
      isUserContext,
    ]
  );

  const receiverId = useMemo(
    () =>
      isAgentContext
        ? data?.requester?._id ?? localState.userId
        : data?.assignee?._id ?? localState.agentId,
    [
      data?.requester?._id,
      data?.assignee?._id,
      localState.agentId,
      localState.userId,
      isAgentContext,
    ]
  );

  const syncTicketState = useCallback((resp: any) => {
    const payload = resp?.data ?? resp ?? null;
    if (!payload) return;

    setData(payload);
    setLoading(false);
    setLocalState({
      action: "commented",
      ticketId: payload?._id ?? "",
      agentId: payload?.assignee?._id ?? "",
      userId: payload?.requester?._id ?? "",
    });
    setInteraction(
      Array.isArray(payload?.interactions) ? payload.interactions : []
    );
  }, []);

  useEffect(() => {
    if (initialTicket) {
      syncTicketState({ data: initialTicket });
    }
  }, [initialTicket, syncTicketState]);

  useEffect(() => {
    let cancelled = false;
    const fetchAgents = async () => {
      if (!data || data?.assignee?._id) return;
      try {
        const resp: any = await Fetch(
          "/api/support/agents",
          { availability: true },
          5000,
          true,
          false
        );
        if (!cancelled && resp?.success) {
          setAgents(resp.data?.result ?? []);
        }
      } catch (error) {
        console.log("Failed to load agents:", error);
      }
    };
    fetchAgents();
    return () => {
      cancelled = true;
    };
  }, [data]);

  const refreshTicket = useCallback(async () => {
    if (!localState.ticketId) return;
    try {
      const resp: any = await Fetch(
        `/api/support/tickets/${localState.ticketId}`,
        {},
        6000,
        true,
        false
      );
      if (resp?.success) {
        syncTicketState(resp);
      }
    } catch (error) {
      console.log("Failed to refresh ticket:", error);
    }
  }, [localState.ticketId, syncTicketState]);

  useEffect(() => {
    if (
      !data ||
      data.status === "closed" ||
      !data.assignee?._id ||
      !senderId ||
      !receiverId
    ) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const instance = io(SOCKET_URL, SUPPORT_SOCKET_OPTIONS);
    socketRef.current = instance;

    const handleConnect = () => {
      instance.emit("addUser", senderId);
    };

    const handleIncoming = (incoming: any) => {
      if (!incoming) return;
      if (incoming.ticketId && incoming.ticketId !== localState.ticketId)
        return;
      if (incoming.senderId !== receiverId) return;
      refreshTicket();
    };

    instance.on("connect", handleConnect);
    instance.on("getMessage", handleIncoming);

    return () => {
      instance.off("connect", handleConnect);
      instance.off("getMessage", handleIncoming);
      instance.disconnect();
      socketRef.current = null;
    };
  }, [data, refreshTicket, senderId, receiverId, localState.ticketId]);

  useEffect(() => {
    if (!statusMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        statusMenuRef.current &&
        !statusMenuRef.current.contains(event.target as Node)
      ) {
        setStatusMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [statusMenuOpen]);

  const handleStatusChange = useCallback(
    async (status: string) => {
      if (!localState.ticketId || !status) return;
      setStatusMenuOpen(false);
      try {
        const response: any = await Fetch(
          `/api/support/tickets/${localState.ticketId}/${status}`,
          {},
          5000,
          true,
          false
        );
        if (response?.success && response?.message === "updated") {
          syncTicketState(response);
        } else if (response?.message) {
          toast.warn(response.message);
        }
      } catch (error: any) {
        toast.error(error?.message ?? "Unable to update status right now.");
      }
    },
    [localState.ticketId, syncTicketState]
  );

  const handleAssignManually = useCallback(
    async (event: any) => {
      event.preventDefault();
      if (!selectedAgentId) {
        toast.warn("Please select an agent before assigning.");
        return;
      }
      if (!localState.ticketId) return;
      try {
        setAssigning(true);
        const resp: any = await Post("/api/support/tickets/manually-assigned", {
          agentId: selectedAgentId,
          ticketId: localState.ticketId,
        });
        if (resp?.success) {
          syncTicketState(resp);
          setSelectedAgentId("");
        }
      } catch (error: any) {
        toast.error(error?.message ?? "Failed to assign ticket, please retry.");
      } finally {
        setAssigning(false);
      }
    },
    [selectedAgentId, localState.ticketId, syncTicketState]
  );

  const handleSubmitMessage = useCallback(
    async (event: any) => {
      event.preventDefault();
      const trimmed = message.trim();
      if (!trimmed) {
        toast.warn("Type your message before sending.");
        return;
      }
      if (!localState.ticketId || !senderId || !receiverId) {
        toast.warn("Ticket is not ready for replies yet.");
        return;
      }

      const optimistic = {
        initiator: senderId,
        receiver: receiverId,
        initiatorType: isAgentContext ? "Agent" : "User",
        receiverType: isAgentContext ? "User" : "Agent",
        isSender: true,
        content: trimmed,
        timestamp: new Date(),
        action: localState.action,
        optimistic: true,
      };

      setInteraction((prev) => [...prev, optimistic]);

      try {
        setSendingMessage(true);
        const response: any = await Post("/api/support/tickets/interactions", {
          content: trimmed,
          initiator: senderId,
          receiver: receiverId,
          action: localState.action,
          ticketId: localState.ticketId,
        });
        if (response?.success) {
          syncTicketState(response);
          setMessage("");
        } else {
          await refreshTicket();
          setMessage("");
        }
      } catch (error) {
        console.log("Failed to submit interaction:", error);
        toast.error("Unable to send message. Please try again.");
        await refreshTicket();
        setMessage("");
      } finally {
        setSendingMessage(false);
      }
    },
    [
      message,
      localState.ticketId,
      localState.action,
      senderId,
      receiverId,
      isAgentContext,
      syncTicketState,
      refreshTicket,
    ]
  );

  if (loading && localState.ticketId) {
    return <Loader />;
  }

  const statusTone = getStatusTone(data?.status);
  const manualAssignAvailable = !data?.assignee && agents.length > 0;
  const conversationLocked =
    String(data?.status ?? "").toLowerCase() === "closed";

  return (
    <div className="mt-5 flex flex-col gap-6">
      <section className="rounded-2xl border border-slate-200 bg-white/80 shadow-sm">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Ticket
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">
              #{data?._id?.slice(-8) ?? "N/A"} •{" "}
              {data?.title ?? "Support request"}
            </h2>
            <p className="text-sm text-slate-500">
              Created on{" "}
              {data?.createdAt
                ? dayjs(data.createdAt).format("MMM D, YYYY")
                : "Unknown"}
            </p>
          </div>

          <div className="flex flex-col items-end gap-3 sm:flex-row sm:items-center">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${statusTone}`}
            >
              <span className="inline-block h-2 w-2 rounded-full bg-current opacity-75" />
              {formatStatusLabel(data?.status)}
            </span>
            {isAgentContext && data?.status !== "closed" && (
              <div className="relative" ref={statusMenuRef}>
                <button
                  type="button"
                  onClick={() => setStatusMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  Update status
                  <IoIosArrowDropdownCircle size={18} />
                </button>
                {statusMenuOpen && (
                  <ul className="absolute right-0 top-11 z-20 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    {ticketStatuses.map((status) => (
                      <li key={status.value}>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(status.value)}
                          className="flex w-full items-center justify-between px-4 py-2 text-left text-sm text-slate-600 transition hover:bg-slate-100"
                        >
                          {status.label}
                          {data?.status === status.value && (
                            <span className="text-xs text-emerald-500">
                              Current
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </header>

        <div className="grid gap-6 p-5 lg:grid-cols-3">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Requester
            </p>
            <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-sm">
              <p className="text-sm font-semibold text-slate-800">
                {requesterDisplayName}
              </p>
              <p className="text-xs text-slate-500">
                {data?.requester?.email ?? "Email not available"}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Assigned Agent
            </p>
            <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-sm">
              {data?.assignee ? (
                <>
                  <p className="text-sm font-semibold text-slate-800">
                    {agentDisplayName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {data?.assignee?.email ?? "Email not available"}
                  </p>
                </>
              ) : (
                <p className="text-sm text-amber-600">
                  Not assigned • awaiting agent
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-sm">
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Due Date
              </p>
              <p className="text-sm font-semibold text-slate-800">
                {data?.dueDate
                  ? dayjs(data.dueDate).format("MMM D, YYYY • h:mm A")
                  : "Not set"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-sm">
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Priority
              </p>
              <p className="text-sm font-semibold text-slate-800">
                {formatStatusLabel(data?.priority ?? "Normal")}
              </p>
            </div>
          </div>
        </div>

        {data?.description && (
          <div className="border-t border-slate-100 p-5">
            <h3 className="text-sm font-semibold text-slate-700">Summary</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {data.description}
            </p>
          </div>
        )}

        {Array.isArray(data?.tags) && data.tags.length > 0 && (
          <div className="border-t border-slate-100 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tags
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.tags.map((tag: string) => (
                <span
                  key={tag}
                  className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                >
                  {formatStatusLabel(tag)}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {manualAssignAvailable && (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 shadow-sm">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-semibold text-slate-800">
              Assign this ticket to an available agent
            </h3>
          </div>
          <form
            onSubmit={handleAssignManually}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <select
              required
              value={selectedAgentId}
              disabled={assigning}
              onChange={(event) => setSelectedAgentId(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 sm:w-64"
            >
              <option value="">-- Select Agent --</option>
              {agents.map((agent) => (
                <option key={agent._id} value={agent._id}>
                  {agent.name ?? agent.fullName ?? agent.email}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={assigning}
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {assigning ? "Assigning…" : "Assign Manually"}
            </button>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white/80 shadow-sm">
        <header className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h3 className="text-base font-semibold text-slate-800">
              Conversation timeline
            </h3>
            <p className="text-xs text-slate-500">
              Messages appear instantly. Agent replies align on the right,
              customer replies on the left.
            </p>
          </div>
        </header>

        <div className="max-h-[420px] space-y-4 overflow-y-auto p-5 pr-6">
          {!interaction?.length ? (
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              No interactions recorded yet. Start the conversation below.
            </div>
          ) : (
            interaction.map((interact: any, index: number) => {
              const initiatorType = (
                interact?.initiatorType ?? ""
              ).toLowerCase();
              const isMine = isAgentContext
                ? initiatorType === "agent"
                : initiatorType === "user";
              const displayName =
                initiatorType === "agent"
                  ? agentDisplayName
                  : requesterDisplayName;
              const bubbleTone = isMine
                ? "bg-blue-600 text-white rounded-br-sm"
                : "bg-slate-100 text-slate-800 rounded-bl-sm";
              const key =
                interact?._id ?? interact?.timestamp ?? `interaction-${index}`;

              return (
                <div
                  key={key}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`relative max-w-[82%] rounded-2xl px-4 py-3 shadow ${bubbleTone}`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                        {!isMine && (
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500 text-white">
                            {displayName.charAt(0)}
                          </span>
                        )}
                        <span>{isMine ? "You" : displayName}</span>
                      </div>
                      <span className="text-[10px] text-blue-100">
                        {interact?.timestamp
                          ? dayjs(interact.timestamp).fromNow()
                          : "Just now"}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {interact?.content ?? "Status update recorded."}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {data?.status !== "closed" && (
          <form
            onSubmit={handleSubmitMessage}
            className="flex flex-col gap-3 border-t border-slate-100 p-5"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Interaction Type
              </label>
              <select
                value={localState.action}
                onChange={(event) =>
                  setLocalState((prev) => ({
                    ...prev,
                    action: event.target.value,
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 sm:w-52"
              >
                <option value="commented">Comment</option>
                <option value="status_update">Status Update</option>
                <option value="internal_note">Internal Note</option>
              </select>
            </div>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={3}
              disabled={sendingMessage || conversationLocked}
              placeholder={
                conversationLocked
                  ? "This ticket has been closed."
                  : "Type your message for the support agent..."
              }
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-inner transition focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-slate-100"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <span>
                {conversationLocked
                  ? "Ticket closed — new replies are disabled."
                  : "Replies go straight to the assigned support agent."}
              </span>
              <button
                type="submit"
                disabled={sendingMessage || conversationLocked}
                className={`inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:bg-blue-400`}
              >
                {sendingMessage ? "Sending…" : "Send reply"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};

export default EditHelpDeskUser;
