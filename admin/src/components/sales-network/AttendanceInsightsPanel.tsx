"use client";

import dayjs from "dayjs";
import {
  Area,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  ResponsiveContainer,
} from "recharts";
import { Fetch } from "@/hooks/apiUtils";
import Loader from "@/components/common/Loader";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatMinutes, formatStatus, getStatusBadge } from "./helpers";
import {
  VisitRecordLite,
  VisitSparklinePoint,
  AttendanceRecordLite,
} from "./types";

type PaginationState = {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
} | null;

type AttendanceStats = {
  totalRecords?: number;
  completedDays?: number;
  inProgressDays?: number;
  openVisits?: number;
  totalVisits?: number;
  completedVisits?: number;
  totalDurationMinutes?: number;
};

type VisitStats = {
  withOutcome?: number;
  totalVisits?: number;
  completedVisits?: number;
  inProgressVisits?: number;
  averageDurationMinutes?: number;
};

interface AttendanceInsightsPanelProps {
  memberId: string;
  stats?: AttendanceStats;
  visitStats?: VisitStats;
  visitSparklineData?: VisitSparklinePoint[];
}

const attendanceRanges = ["7", "30", "90"];

const AttendanceInsightsPanel: React.FC<AttendanceInsightsPanelProps> = ({
  memberId,
  stats,
  visitStats,
  visitSparklineData = [],
}) => {
  const [activeTab, setActiveTab] = useState<"attendance" | "visits">(
    "attendance"
  );
  const [attendanceRange, setAttendanceRange] = useState("30");
  const [attendanceState, setAttendanceState] = useState<{
    loading: boolean;
    records: AttendanceRecordLite[];
    pagination: PaginationState;
    error: string;
  }>({
    loading: true,
    records: [],
    pagination: null,
    error: "",
  });
  const [visitFilters, setVisitFilters] = useState({
    range: "30",
    status: "all",
    page: 1,
    limit: 10,
  });
  const [visitState, setVisitState] = useState<{
    loading: boolean;
    records: VisitRecordLite[];
    pagination: PaginationState;
    error: string;
  }>({
    loading: true,
    records: [],
    pagination: null,
    error: "",
  });

  const fetchAttendance = useCallback(async () => {
    if (!memberId) return;
    setAttendanceState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const rangeDays = Number(attendanceRange);
      const params: Record<string, any> = {
        salesPersonId: memberId,
        page: 1,
        limit: 10,
        sortKey: "visitDate",
        sortDir: "desc",
      };

      if (!Number.isNaN(rangeDays) && rangeDays > 0) {
        params.startDate = dayjs()
          .subtract(rangeDays - 1, "day")
          .format("YYYY-MM-DD");
        params.endDate = dayjs().format("YYYY-MM-DD");
      }

      const response: any = await Fetch(
        "/api/sales/attendance",
        params,
        12000,
        true,
        false
      );

      if (response?.success) {
        const payload = response?.data;
        setAttendanceState({
          loading: false,
          records: payload?.result ?? payload ?? [],
          pagination: payload?.pagination ?? null,
          error: "",
        });
      } else {
        setAttendanceState({
          loading: false,
          records: [],
          pagination: null,
          error: response?.message || "Failed to fetch attendance records",
        });
      }
    } catch (error: any) {
      setAttendanceState({
        loading: false,
        records: [],
        pagination: null,
        error: error?.message || "Failed to fetch attendance records",
      });
    }
  }, [memberId, attendanceRange]);

  const fetchVisits = useCallback(async () => {
    if (!memberId) return;
    setVisitState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const rangeDays = Number(visitFilters.range);
      const params: Record<string, any> = {
        salesPersonId: memberId,
        page: visitFilters.page,
        limit: visitFilters.limit,
        sortKey: "visitDate",
        sortDir: "desc",
      };
      if (visitFilters.status !== "all") {
        params.status = visitFilters.status;
      }
      if (!Number.isNaN(rangeDays) && rangeDays > 0) {
        params.startDate = dayjs()
          .subtract(rangeDays - 1, "day")
          .format("YYYY-MM-DD");
        params.endDate = dayjs().format("YYYY-MM-DD");
      }

      const response: any = await Fetch(
        "/api/sales/visits",
        params,
        12000,
        true,
        false
      );

      if (response?.success) {
        const payload = response?.data;
        setVisitState({
          loading: false,
          records: payload?.result ?? [],
          pagination: payload?.pagination ?? null,
          error: "",
        });
      } else {
        setVisitState({
          loading: false,
          records: [],
          pagination: null,
          error: response?.message || "Failed to fetch visit logs",
        });
      }
    } catch (error: any) {
      setVisitState({
        loading: false,
        records: [],
        pagination: null,
        error: error?.message || "Failed to fetch visit logs",
      });
    }
  }, [memberId, visitFilters]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  useEffect(() => {
    fetchVisits();
  }, [fetchVisits]);

  const attendanceCards = useMemo(
    () => [
      {
        label: "Active Days",
        value: stats?.completedDays ?? 0,
        helper: `${stats?.totalRecords ?? 0} records`,
      },
      {
        label: "Open Visits",
        value: stats?.openVisits ?? 0,
        helper: `In progress • ${stats?.inProgressDays ?? 0} days`,
      },
      {
        label: "Total Check-ins",
        value: stats?.totalVisits ?? 0,
        helper: `${stats?.completedVisits ?? 0} completed`,
      },
      {
        label: "Field Hours Logged",
        value: formatMinutes(stats?.totalDurationMinutes ?? 0),
        helper: "Across recorded attendance",
      },
    ],
    [stats]
  );

  const visitCards = useMemo(
    () => [
      {
        label: "Total Visits",
        value: visitStats?.totalVisits ?? 0,
        helper: "Across selected window",
      },
      {
        label: "Completed",
        value: visitStats?.completedVisits ?? 0,
        helper: `${visitStats?.inProgressVisits ?? 0} in progress`,
      },
      {
        label: "With Outcomes",
        value: visitStats?.withOutcome ?? 0,
        helper: "Feedback captured",
      },
      {
        label: "Avg Duration",
        value: formatMinutes(visitStats?.averageDurationMinutes ?? 0),
        helper: "Per completed visit",
      },
    ],
    [visitStats]
  );

  return (
    <section className="rounded-3xl bg-whiteBg p-4">
      <div className="flex flex-wrap items-center gap-2 rounded-full bg-gray-100 p-1 text-sm font-semibold text-iconBlack">
        {[
          { key: "attendance", label: "Attendance Insights" },
          { key: "visits", label: "Visit Logs" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as "attendance" | "visits")}
            className={`flex-1 rounded-full px-4 py-2 transition ${
              activeTab === tab.key ? "bg-white text-primary" : "text-iconBlack"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "attendance" ? (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            {attendanceCards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-gray-100 px-4 py-3"
              >
                <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                  {card.label}
                </p>
                <p className="mt-2 text-lg font-semibold text-iconBlack">
                  {card.value}
                </p>
                <p className="text-xs text-iconBlack/60">{card.helper}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {attendanceRanges.map((range) => (
                <button
                  key={range}
                  onClick={() => setAttendanceRange(range)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    attendanceRange === range
                      ? "bg-primary text-white"
                      : "border border-gray-200 text-iconBlack hover:border-primary hover:text-primary"
                  }`}
                >
                  Last {range}d
                </button>
              ))}
            </div>
            <p className="text-xs text-iconBlack/60">
              Showing activity for the selected window.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-gray-100">
            <table className="min-w-full divide-y divide-gray-100 text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-iconBlack/70">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Visits</th>
                  <th className="px-4 py-3">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {attendanceState.loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center">
                      <Loader />
                    </td>
                  </tr>
                ) : attendanceState.error ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-sm text-rose-600"
                    >
                      {attendanceState.error}
                    </td>
                  </tr>
                ) : attendanceState.records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-sm text-iconBlack/60"
                    >
                      No attendance captured for the selected range.
                    </td>
                  </tr>
                ) : (
                  attendanceState.records.map((record) => (
                    <tr key={record._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-iconBlack/70">
                        {record.visitDate
                          ? dayjs(record.visitDate).format("DD MMM YYYY")
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={getStatusBadge(record.status)}>
                          {formatStatus(record.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-iconBlack/70">
                        {record.beatPlan?.name || "Unassigned"}
                      </td>
                      <td className="px-4 py-3 text-iconBlack/70">
                        {record.summary?.completedVisits ?? 0} /{" "}
                        {record.summary?.totalVisits ?? 0}
                      </td>
                      <td className="px-4 py-3 text-iconBlack/70">
                        {formatMinutes(
                          record.summary?.totalDurationMinutes ?? 0
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            {visitCards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-gray-100 px-4 py-3"
              >
                <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                  {card.label}
                </p>
                <p className="mt-2 text-lg font-semibold text-iconBlack">
                  {card.value}
                </p>
                <p className="text-xs text-iconBlack/60">{card.helper}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-gray-100 p-4">
            <h4 className="text-sm font-semibold text-iconBlack">
              Visit Sparkline (Daily)
            </h4>
            <div className="mt-3 h-36">
              {visitSparklineData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={visitSparklineData}>
                    <defs>
                      <linearGradient
                        id="visitSparkGradient"
                        x1="0"
                        x2="0"
                        y1="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#22c55e"
                          stopOpacity={0.4}
                        />
                        <stop
                          offset="95%"
                          stopColor="#22c55e"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="totalVisits"
                      name="Total Visits"
                      stroke="#22c55e"
                      strokeWidth={2}
                      fill="url(#visitSparkGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-iconBlack/60">
                  Visit timeline unavailable for selected filters.
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-gray-100">
            <table className="min-w-full divide-y divide-gray-100 text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-iconBlack/70">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Check-in</th>
                  <th className="px-4 py-3">Dealer</th>
                  <th className="px-4 py-3">Outcome</th>
                  <th className="px-4 py-3">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visitState.loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center">
                      <Loader />
                    </td>
                  </tr>
                ) : visitState.error ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-sm text-rose-600"
                    >
                      {visitState.error}
                    </td>
                  </tr>
                ) : visitState.records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-sm text-iconBlack/60"
                    >
                      No recent visits to show.
                    </td>
                  </tr>
                ) : (
                  visitState.records.map((visit) => (
                    <tr key={visit._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-iconBlack/70">
                        {visit.visitDate
                          ? dayjs(visit.visitDate).format("DD MMM YYYY")
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-iconBlack/70">
                        {visit.checkInTime
                          ? dayjs(visit.checkInTime).format("hh:mm A")
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-iconBlack/70">
                        {visit.dealer?.name || "Unassigned"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={getStatusBadge(
                            visit.visitOutcome || visit.visitStatus
                          )}
                        >
                          {formatStatus(
                            visit.visitOutcome || visit.visitStatus
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-iconBlack/70">
                        {formatMinutes(visit.visitDurationMinutes ?? 0)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {visitState.pagination && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-iconBlack/70">
              <p>
                Page {visitState.pagination.currentPage} of{" "}
                {visitState.pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setVisitFilters((prev) => ({
                      ...prev,
                      page: Math.max(prev.page - 1, 1),
                    }))
                  }
                  disabled={visitState.pagination.currentPage <= 1}
                  className="rounded-full border border-gray-200 px-4 py-2 font-semibold transition hover:border-primary hover:text-iconBlack disabled:cursor-not-allowed disabled:border-gray-100 disabled:text-gray-400"
                >
                  Previous
                </button>
                <button
                  onClick={() =>
                    setVisitFilters((prev) => ({
                      ...prev,
                      page: Math.min(
                        prev.page + 1,
                        visitState.pagination?.totalPages ?? prev.page + 1
                      ),
                    }))
                  }
                  disabled={
                    visitState.pagination.currentPage >=
                    visitState.pagination.totalPages
                  }
                  className="rounded-full border border-gray-200 px-4 py-2 font-semibold transition hover:border-primary hover:text-iconBlack disabled:cursor-not-allowed disabled:border-gray-100 disabled:text-gray-400"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default AttendanceInsightsPanel;
