"use client";

import clsx from "clsx";
import dayjs from "dayjs";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { Fetch, Patch } from "@/hooks/apiUtils";
import Button from "@/components/common/Button";
import Wrapper from "@/components/common/Wrapper";
import NotificationComposer from "@/components/notifications/NotificationComposer";
import BroadcastHistory from "@/components/notifications/BroadcastHistory";
import relativeTime from "dayjs/plugin/relativeTime";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FaBell,
  FaList,
  FaSearch,
  FaStream,
  FaUserTie,
  FaRegClock,
  FaTrashAlt,
  FaLifeRing,
  FaPaperPlane,
  FaShoppingCart,
  FaEnvelopeOpenText,
} from "react-icons/fa";

dayjs.extend(relativeTime);

interface NotificationRecord {
  to?: any;
  from?: any;
  _id: string;
  type: string;
  title: string;
  status: string;
  message: string;
  createdAt: string;
  toDisplayName?: string;
  fromDisplayName?: string;
}

interface Pagination {
  totalPages: number;
  totalItems: number;
  currentPage: number;
  itemsPerPage: number;
}

const NOTIFICATIONS_ENDPOINT = endpoints["Notification"].url;
const PAGE_LIMIT = 10;

const statusBadgeClasses: Record<string, string> = {
  unread: "bg-blue-500/10 text-blue-600 border border-blue-100",
  read: "bg-emerald-500/10 text-emerald-600 border border-emerald-100",
  deleted: "bg-slate-500/10 text-slate-600 border border-slate-100",
};

const typeBadgeClasses: Record<string, string> = {
  order_created: "bg-purple-500/10 text-purple-600 border border-purple-100",
  order_confirmation:
    "bg-purple-500/10 text-purple-600 border border-purple-100",
  order_created_admin:
    "bg-purple-500/10 text-purple-600 border border-purple-100",
  ticket_created: "bg-amber-500/10 text-amber-600 border border-amber-100",
  ticket_created_admin:
    "bg-amber-500/10 text-amber-600 border border-amber-100",
  ticket_assigned: "bg-sky-500/10 text-sky-600 border border-sky-100",
  ticket_status_update: "bg-cyan-500/10 text-cyan-600 border border-cyan-100",
};

const statusFilters: Array<{
  value: "all" | "unread" | "read" | "deleted";
  label: string;
  gradient: string;
}> = [
  { value: "all", label: "All", gradient: "from-blue-600 to-purple-600" },
  { value: "unread", label: "Unread", gradient: "from-sky-500 to-blue-500" },
  { value: "read", label: "Read", gradient: "from-emerald-500 to-emerald-600" },
  {
    value: "deleted",
    label: "Archived",
    gradient: "from-slate-500 to-slate-600",
  },
];

const formatStatus = (status: string) =>
  status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const computeDisplayName = (participant: any): string => {
  if (!participant) return "-";
  const user = participant.user || {};
  return (
    participant.displayName ||
    user.fullName ||
    user.name ||
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.username ||
    user.email ||
    user.phone ||
    "-"
  );
};

// const getInitials = (name: string) => {
//   if (!name) return "NA";
//   const parts = name.trim().split(/\s+/);
//   if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
//   return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
// };

const getTypeIcon = (type: string) => {
  if (type.includes("order")) return FaShoppingCart;
  if (type.includes("ticket")) return FaLifeRing;
  if (type.includes("message")) return FaPaperPlane;
  if (type.includes("admin")) return FaUserTie;
  return FaBell;
};

const NotificationsPage = () => {
  const [pageTab, setPageTab] = useState<"send" | "history" | "feed">("send");
  const [historyKey, setHistoryKey] = useState(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    totalPages: 1,
    totalItems: 0,
    currentPage: 1,
    itemsPerPage: PAGE_LIMIT,
  });
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markAllLoading, setMarkAllLoading] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "unread" | "read" | "deleted"
  >("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [viewMode, setViewMode] = useState<"card" | "timeline">("card");
  const [stats, setStats] = useState({
    total: 0,
    read: 0,
    unread: 0,
    deleted: 0,
  });

  const fetchStats = useCallback(async () => {
    try {
      const response: any = await Fetch(
        `${NOTIFICATIONS_ENDPOINT}/stats`,
        {},
        10000,
        true,
        false
      );
      const payload = response?.data ?? response ?? {};
      setStats({
        total: payload.total ?? 0,
        read: payload.read ?? 0,
        unread: payload.unread ?? 0,
        deleted: payload.deleted ?? 0,
      });
    } catch (err) {
      console.error("Failed to load notification stats", err);
    }
  }, []);

  const fetchNotifications = useCallback(async (page: number) => {
    setLoading(true);
    setError(null);
    try {
      const response: any = await Fetch(
        NOTIFICATIONS_ENDPOINT,
        { page, limit: PAGE_LIMIT },
        10000,
        true,
        false
      );

      const payload = response?.data ?? response ?? {};
      const items: NotificationRecord[] = (payload.result ?? []).map(
        (item: NotificationRecord) => ({
          ...item,
          status: (item.status || "unread").toLowerCase(),
          type: item.type || "general",
          toDisplayName: computeDisplayName(item.to),
          fromDisplayName: computeDisplayName(item.from),
        })
      );

      const paginationData = payload.pagination ?? {};

      setNotifications(items);
      setPagination({
        totalPages: paginationData.totalPages ?? 1,
        totalItems: paginationData.totalItems ?? items.length,
        currentPage: paginationData.currentPage ?? page,
        itemsPerPage: paginationData.itemsPerPage ?? PAGE_LIMIT,
      });
      const resolvedPage = paginationData.currentPage ?? page;
      setCurrentPage((prev) => (prev === resolvedPage ? prev : resolvedPage));
    } catch (err: any) {
      setError(err?.message ?? "Failed to fetch notifications.");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(currentPage);
    fetchStats();
  }, [currentPage, fetchNotifications, fetchStats]);

  const handleRefresh = useCallback(async () => {
    await Promise.all([fetchNotifications(currentPage), fetchStats()]);
  }, [currentPage, fetchNotifications, fetchStats]);

  const handleMarkAsRead = useCallback(
    async (id: string, status: string) => {
      if (!id || status === "read" || status === "deleted") return;
      setMarkingId(id);
      try {
        await Patch(`${NOTIFICATIONS_ENDPOINT}/read?notificationId=${id}`, {});
        await Promise.all([fetchNotifications(currentPage), fetchStats()]);
      } catch (err) {
        console.error("Failed to mark notification as read", err);
      } finally {
        setMarkingId(null);
      }
    },
    [currentPage, fetchNotifications, fetchStats]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    if (stats.unread === 0) return;
    setMarkAllLoading(true);
    try {
      await Patch(`${NOTIFICATIONS_ENDPOINT}/read?markAll=true`, {});
      await fetchStats();
      if (currentPage === 1) {
        await fetchNotifications(1);
      } else {
        setCurrentPage(1);
      }
    } catch (err) {
      console.error("Failed to mark all notifications as read", err);
    } finally {
      setMarkAllLoading(false);
    }
  }, [currentPage, fetchNotifications, fetchStats, stats.unread]);

  const handlePageChange = (direction: "prev" | "next") => {
    if (direction === "prev" && currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
    if (direction === "next" && currentPage < pagination.totalPages) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const typeOptions = useMemo(() => {
    const unique = Array.from(
      new Set(notifications.map((item) => item.type).filter(Boolean))
    );
    return unique.sort();
  }, [notifications]);

  useEffect(() => {
    if (typeFilter !== "all" && !typeOptions.includes(typeFilter)) {
      setTypeFilter("all");
    }
  }, [typeOptions, typeFilter]);

  const filteredNotifications = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return notifications.filter((notification) => {
      const statusMatches =
        statusFilter === "all" || notification.status === statusFilter;

      const typeMatches =
        typeFilter === "all" || notification.type === typeFilter;

      const searchMatches =
        term.length === 0 ||
        [
          notification.title,
          notification.message,
          notification.toDisplayName,
          notification.fromDisplayName,
          notification.type,
        ]
          .filter(Boolean)
          .some((value: any) => value.toString().toLowerCase().includes(term));

      return statusMatches && typeMatches && searchMatches;
    });
  }, [notifications, statusFilter, typeFilter, searchTerm]);

  const hasNotifications = filteredNotifications.length > 0;

  return (
    <AuthGuard>
      <Wrapper>
        {/* Tabs: compose a custom notification, see what was sent, or the activity feed */}
        <div className="mb-5 flex flex-wrap gap-1 rounded-2xl border border-line bg-surface p-1 shadow-card md:w-fit">
          {(
            [
              ["send", "Send notification"],
              ["history", "Sent history"],
              ["feed", "Activity feed"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPageTab(key)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                pageTab === key ? "bg-brand text-white shadow" : "text-muted hover:text-content"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {pageTab === "send" && (
          <NotificationComposer
            onSent={() => {
              setHistoryKey((k) => k + 1);
              setPageTab("history");
            }}
          />
        )}
        {pageTab === "history" && <BroadcastHistory refreshKey={historyKey} />}
        {pageTab === "feed" && (
        <>
        <div className="relative mb-5 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.08),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(14,165,233,0.15),transparent_30%)]" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.3em] text-white/60">
                Signal Board
              </p>
              <h1 className="text-2xl font-semibold">Notification Center</h1>
              <p className="max-w-2xl text-sm text-white/70">
                Live feed of every order, support, and automation event. Use
                quick filters to triage and acknowledge what matters.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                text="Refresh"
                onClick={handleRefresh}
                classes="hover:!text-white bg-white/10 border-white/30 text-white hover:bg-white/20"
              />
              <Button
                text="Mark all as read"
                isLoading={markAllLoading}
                onClick={handleMarkAllAsRead}
                classes={clsx(
                  "!text-white border border-emerald-400/80 bg-emerald-500/80 hover:bg-emerald-400/90",
                  stats.unread === 0 &&
                    "!bg-white/15 !text-white/40 border-white/20 hover:!bg-white/15"
                )}
              />
            </div>
          </div>
        </div>

        <div className="mb-5 px-1 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Signals",
              value: stats.total,
              sub: "Across all sources",
              icon: FaBell,
              gradient:
                "from-indigo-500/80 via-purple-500/80 to-fuchsia-500/80",
            },
            {
              label: "Unread",
              value: stats.unread,
              sub: "Awaiting attention",
              icon: FaRegClock,
              gradient: "from-sky-500/80 via-cyan-500/80 to-blue-500/80",
            },
            {
              label: "Read",
              value: stats.read,
              sub: stats.total
                ? `${Math.round((stats.read / stats.total) * 100)}% cleared`
                : "No traffic yet",
              icon: FaEnvelopeOpenText,
              gradient: "from-emerald-500/80 via-teal-500/80 to-lime-500/80",
            },
            {
              label: "Archived",
              value: stats.deleted,
              sub: "Muted signals",
              icon: FaTrashAlt,
              gradient: "from-slate-500/80 via-slate-600/80 to-slate-700/80",
            },
          ].map((card) => {
            const fill =
              card.label === "Read" && stats.total
                ? Math.min(100, Math.round((stats.read / stats.total) * 100))
                : card.label === "Unread" && stats.total
                ? Math.min(100, Math.round((stats.unread / stats.total) * 100))
                : card.label === "Archived" && stats.total
                ? Math.min(100, Math.round((stats.deleted / stats.total) * 100))
                : 100;

            return (
              <div
                key={card.label}
                className="relative overflow-hidden rounded-2xl bg-white/80 p-4 shadow-xl backdrop-blur transition hover:-translate-y-0.5 hover:shadow-2xl"
              >
                <div
                  className={clsx(
                    "pointer-events-none absolute inset-0 opacity-80 bg-gradient-to-br",
                    card.gradient
                  )}
                />
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-white/80">
                      {card.sub}
                    </p>
                    <p className="mt-1 text-lg font-semibold text-white">
                      {card.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold text-white drop-shadow-sm">
                      {card.value.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/25 text-white shadow-inner">
                    <card.icon className="h-5 w-5" />
                  </div>
                </div>
                <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-white/30">
                  <div
                    style={{ width: `${fill}%` }}
                    className="absolute inset-y-0 left-0 rounded-full bg-white"
                  />
                </div>
                <p className="relative mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                  {card.label === "Total Signals"
                    ? "Overview"
                    : `${fill}% of total`}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {statusFilters.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={clsx(
                  "group inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200",
                  statusFilter === option.value
                    ? "border-transparent text-white shadow-md bg-gradient-to-r " +
                        option.gradient
                    : "border-infobg text-iconBlack hover:bg-infobg/70"
                )}
              >
                <span
                  className={clsx(
                    "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                    statusFilter === option.value
                      ? "bg-white/25"
                      : "bg-infobg text-iconBlack"
                  )}
                >
                  {option.value === "all"
                    ? stats.total
                    : option.value === "unread"
                    ? stats.unread
                    : option.value === "read"
                    ? stats.read
                    : stats.deleted}
                </span>
                {option.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative">
              <FaSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search title, message, recipient..."
                className="w-full rounded-lg border border-infobg bg-whiteBg py-2 pl-10 pr-3 text-sm text-iconBlack placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary md:w-72"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="w-full rounded-lg border border-infobg bg-whiteBg px-3 py-2 text-sm text-iconBlack focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary md:w-56"
            >
              <option value="all">All notification types</option>
              {typeOptions.map((type) => (
                <option key={type} value={type}>
                  {formatStatus(type)}
                </option>
              ))}
            </select>

            <div className="flex overflow-hidden rounded-md border border-infobg">
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={clsx(
                  "flex items-center gap-2 px-3 py-2 text-sm font-medium transition",
                  viewMode === "card"
                    ? "bg-primary text-white"
                    : "bg-whiteBg text-gray-500 hover:bg-infobg/60"
                )}
              >
                <FaList />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("timeline")}
                className={clsx(
                  "flex items-center gap-2 px-3 py-2 text-sm font-medium transition",
                  viewMode === "timeline"
                    ? "bg-primary text-white"
                    : "bg-whiteBg text-gray-500 hover:bg-infobg/60"
                )}
              >
                <FaStream />
                Timeline
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader />
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-600">
            {error}
          </div>
        ) : hasNotifications ? (
          viewMode === "card" ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {filteredNotifications.map((notification) => {
                const statusClass =
                  statusBadgeClasses[notification.status] ||
                  "bg-slate-300/30 text-slate-600 border border-slate-200";
                const typeClass =
                  typeBadgeClasses[notification.type] ||
                  "bg-primary/10 text-primary border border-primary/20";
                const TypeIcon = getTypeIcon(notification.type);

                return (
                  <div
                    key={notification._id}
                    className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/80 p-4 shadow-xl backdrop-blur transition hover:-translate-y-0.5 hover:shadow-2xl"
                  >
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/5 via-white/30 to-white/70 opacity-60" />
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white">
                          <TypeIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-iconBlack">
                            {notification.title || "-"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {dayjs(notification.createdAt).format(
                              "MMM D, YYYY • h:mm A"
                            )}
                          </p>
                        </div>
                      </div>
                      <span
                        className={clsx(
                          "inline-flex items-center whitespace-nowrap gap-2 rounded-full px-3 py-1 text-xs font-semibold capitalize",
                          typeClass
                        )}
                      >
                        {formatStatus(notification.type)}
                      </span>
                    </div>

                    <p className="relative mt-3 line-clamp-4 text-sm text-gray-700">
                      {notification.message || "-"}
                    </p>

                    {/* <div className="mt-6 grid grid-cols-1 gap-3 text-xs text-gray-500 sm:grid-cols-2">
                      <div className="flex items-center gap-3 rounded-md bg-infobg/40 p-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-sm">
                          <FaUserCircle />
                        </div>
                        <div>
                          <p className="font-semibold text-iconBlack">
                            Recipient
                          </p>
                          <p>{notification.toDisplayName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 rounded-md bg-infobg/40 p-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-sm">
                          <FaUserTie />
                        </div>
                        <div>
                          <p className="font-semibold text-iconBlack">From</p>
                          <p>{notification.fromDisplayName}</p>
                        </div>
                      </div>
                    </div> */}

                    <div className="relative mt-4 flex items-center justify-between gap-3">
                      <span
                        className={clsx(
                          "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold capitalize",
                          statusClass
                        )}
                      >
                        <span
                          className={clsx(
                            "h-2 w-2 rounded-full",
                            notification.status === "unread"
                              ? "bg-blue-500"
                              : notification.status === "read"
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          )}
                        />
                        {formatStatus(notification.status)}
                      </span>
                      <button
                        type="button"
                        disabled={
                          notification.status === "read" ||
                          notification.status === "deleted" ||
                          markingId === notification._id ||
                          markAllLoading
                        }
                        onClick={() =>
                          handleMarkAsRead(
                            notification._id,
                            notification.status
                          )
                        }
                        className={clsx(
                          "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition",
                          notification.status === "read" ||
                            notification.status === "deleted"
                            ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
                            : "border-primary text-primary hover:bg-primary hover:text-white",
                          markingId === notification._id && "opacity-70"
                        )}
                      >
                        {markingId === notification._id
                          ? "Marking..."
                          : notification.status === "deleted"
                          ? "Archived"
                          : notification.status === "read"
                          ? "Read"
                          : "Mark as read"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="relative space-y-3 border-l-2 border-infobg/60 pl-5 ml-2">
              {filteredNotifications.map((notification, index) => {
                const statusClass =
                  statusBadgeClasses[notification.status] ||
                  "bg-slate-300/30 text-slate-600 border border-slate-200";
                const typeClass =
                  typeBadgeClasses[notification.type] ||
                  "bg-primary/10 text-primary border border-primary/20";
                const TypeIcon = getTypeIcon(notification.type);

                return (
                  <div key={notification._id} className="relative pl-2">
                    <div className="absolute -left-[35px] flex h-8 w-8 items-center justify-center rounded-full bg-white shadow ring-2 ring-primary/40">
                      <TypeIcon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="rounded-2xl border border-infobg bg-whiteBg p-3 shadow-sm transition hover:border-primary/60 hover:shadow-md">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="flex items-center gap-2 text-sm font-semibold text-iconBlack">
                            #{index + 1} • {notification.title || "-"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {dayjs(notification.createdAt).format(
                              "ddd, MMM D YYYY • h:mm A"
                            )}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={clsx(
                              "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold capitalize",
                              typeClass
                            )}
                          >
                            {formatStatus(notification.type)}
                          </span>
                          <span
                            className={clsx(
                              "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold capitalize",
                              statusClass
                            )}
                          >
                            {formatStatus(notification.status)}
                          </span>
                        </div>
                      </div>

                      <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-600">
                        {notification.message || "-"}
                      </p>

                      {/* <div className="mt-4 grid grid-cols-1 gap-3 text-xs text-gray-500 sm:grid-cols-2">
                        <div className="flex items-center gap-3 rounded-lg bg-infobg/40 p-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-primary shadow-sm">
                            {getInitials(notification.toDisplayName as any)}
                          </div>
                          <div>
                            <p className="font-semibold text-iconBlack">
                              Recipient
                            </p>
                            <p>{notification.toDisplayName}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-lg bg-infobg/40 p-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-primary shadow-sm">
                            {getInitials(notification.fromDisplayName as any)}
                          </div>
                          <div>
                            <p className="font-semibold text-iconBlack">From</p>
                            <p>{notification.fromDisplayName}</p>
                          </div>
                        </div>
                      </div> */}

                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
                        <span>
                          {`Seen ${dayjs(notification.createdAt).fromNow(
                            true
                          )} ago`}
                        </span>
                        <button
                          type="button"
                          disabled={
                            notification.status === "read" ||
                            notification.status === "deleted" ||
                            markingId === notification._id ||
                            markAllLoading
                          }
                          onClick={() =>
                            handleMarkAsRead(
                              notification._id,
                              notification.status
                            )
                          }
                          className={clsx(
                            "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition",
                            notification.status === "read" ||
                              notification.status === "deleted"
                              ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
                              : "border-primary text-primary hover:bg-primary hover:text-iconBlack",
                            markingId === notification._id && "opacity-70"
                          )}
                        >
                          {markingId === notification._id
                            ? "Marking..."
                            : notification.status === "deleted"
                            ? "Archived"
                            : notification.status === "read"
                            ? "Read"
                            : "Mark as read"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="rounded-xl border border-infobg bg-infobg/20 p-10 text-center text-gray-600">
            No notifications found. Adjust your filters or check back later.
          </div>
        )}

        {!loading && hasNotifications && (
          <div className="mt-6 flex flex-col gap-3 text-sm text-gray-500 md:flex-row md:items-center md:justify-between">
            <span>
              Showing {filteredNotifications.length} notification
              {filteredNotifications.length === 1 ? "" : "s"} on page{" "}
              {currentPage} of {pagination.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePageChange("prev")}
                disabled={currentPage === 1}
                className="rounded-md border border-infobg px-3 py-1.5 text-sm font-medium text-iconBlack transition hover:bg-infobg disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span>
                Page {currentPage} • {pagination.totalItems.toLocaleString()}{" "}
                total entries
              </span>
              <button
                type="button"
                onClick={() => handlePageChange("next")}
                disabled={
                  currentPage === pagination.totalPages ||
                  pagination.totalPages === 0
                }
                className="rounded-md border border-infobg px-3 py-1.5 text-sm font-medium text-iconBlack transition hover:bg-infobg disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
        </>
        )}
      </Wrapper>
    </AuthGuard>
  );
};

export default NotificationsPage;
