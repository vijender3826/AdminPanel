import { Fetch } from "@/hooks/apiUtils";
import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  Area,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Legend,
  Tooltip,
  PieChart,
  BarChart,
  RadialBar,
  AreaChart,
  ComposedChart,
  CartesianGrid,
  RadialBarChart,
  ResponsiveContainer,
} from "recharts";

interface StatusData {
  _id: string | null;
  count: number;
}

interface GraphData {
  _id: string;
  count: number;
}

interface ShipmentData {
  _id: string;
  awb?: string;
  status: string;
  provider?: string;
  createdAt?: string;
  trackingId?: string;
  campaignName?: string;
}

interface SupportTicket {
  _id: string;
  title?: string;
  status?: string;
  priority?: string;
  assigneeName?: string;
  requesterEmail?: string;
  createdAt?: string;
}

interface BarterMetrics {
  campaignStatus?: StatusData[];
  assignmentStatus?: StatusData[];
}

interface ShippingMetrics {
  statusBreakdown?: StatusData[];
  recent?: ShipmentData[];
}

interface DashboardData {
  success: boolean;
  summary: {
    totalUsers: number;
    totalInfluencers: number;
    totalEducators: number;
    totalBrands: number;
    totalVideographers?: number;
  };
  userStatusBreakdown: {
    statuses: StatusData[];
    verification: StatusData[];
  };
  influencerStatusBreakdown: StatusData[];
  educatorStatusBreakdown: StatusData[];
  brandStatusBreakdown: StatusData[];
  videographerStatusBreakdown?: StatusData[];
  graphs: {
    users: GraphData[];
    influencers: GraphData[];
    educators: GraphData[];
    brands: GraphData[];
    videographers?: GraphData[];
  };
  barter?: BarterMetrics;
  shipments?: ShippingMetrics;
}

const CHART_COLORS = {
  primary: "#7C3AED",
  primaryLight: "#A78BFA",
  success: "#10B981",
  successLight: "#34D399",
  warning: "#F59E0B",
  warningLight: "#FBBF24",
  error: "#F43F5E",
  errorLight: "#FB7185",
  info: "#0EA5E9",
  infoLight: "#38BDF8",
  slate: "#94A3B8",
  slateDark: "#475569",
};

const STATUS_COLORS: { [key: string]: string } = {
  active: CHART_COLORS.success,
  pending: CHART_COLORS.warning,
  suspended: CHART_COLORS.error,
  approved: CHART_COLORS.primary,
  rejected: CHART_COLORS.error,
  inactive: CHART_COLORS.slate,
  pending_verification: CHART_COLORS.warningLight,
  verified: CHART_COLORS.info,
  invited: CHART_COLORS.infoLight,
  accepted: CHART_COLORS.success,
  declined: CHART_COLORS.error,
  in_progress: CHART_COLORS.primaryLight,
  submitted: CHART_COLORS.info,
  revision_required: CHART_COLORS.warning,
  paid: CHART_COLORS.successLight,
  created: CHART_COLORS.primary,
  label_generated: CHART_COLORS.primaryLight,
  in_transit: CHART_COLORS.info,
  delivered: CHART_COLORS.success,
  cancelled: CHART_COLORS.errorLight,
  failed: CHART_COLORS.error,
  open: CHART_COLORS.primaryLight,
  resolved: CHART_COLORS.success,
  closed: CHART_COLORS.slate,
  re_assigned: CHART_COLORS.warning,
  queued: CHART_COLORS.slateDark,
  escalated: CHART_COLORS.error,
  high: CHART_COLORS.error,
  medium: CHART_COLORS.warning,
  low: CHART_COLORS.successLight,
  null: CHART_COLORS.slate,
};

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/90 px-4 py-3 text-sm text-slate-900 shadow-xl backdrop-blur">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          {label}
        </p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 text-sm"
            >
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor:
                      entry.color || entry.payload?.fill || "#64748b",
                  }}
                />
                {entry.name ?? entry.payload?.name ?? "Value"}
              </span>
              <span className="font-semibold text-slate-900">
                {entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

const Card: React.FC<{
  title: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, eyebrow, actions, children, className = "" }) => (
  <div
    className={`relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl backdrop-blur-xl ${className}`}
  >
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.08),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(14,165,233,0.15),transparent_30%)]" />
    <div className="relative flex items-start justify-between gap-3">
      <div>
        {eyebrow ? (
          <p className="text-[11px] uppercase tracking-[0.26em] text-white/60">
            {eyebrow}
          </p>
        ) : null}
        <h3 className="text-lg font-semibold text-white">{title}</h3>
      </div>
      {actions}
    </div>
    <div className="relative mt-4">{children}</div>
  </div>
);

const TrendPill: React.FC<{ value: number }> = ({ value }) => {
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        positive
          ? "bg-emerald-400/10 text-emerald-200"
          : "bg-rose-400/10 text-rose-200"
      }`}
    >
      {positive ? "▲" : "▼"} {Math.abs(value).toFixed(1)}%
    </span>
  );
};

const HomeDashboard: React.FC = () => {
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [startDate, setStartDate] = useState<string>(() => {
    const date = new Date();
    date.setDate(date.getDate() - 6);
    return date.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [chartType, setChartType] = useState<"composed" | "radial" | "area">(
    "composed"
  );
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [supportLoading, setSupportLoading] = useState<boolean>(false);
  const [supportError, setSupportError] = useState<string>("");

  const fetchDashboardData = async (start: string, end: string) => {
    try {
      setLoading(true);
      setError("");
      const response: any = await Fetch(
        `/api/dashboard?startDate=${start}&endDate=${end}`
      );
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const fetchSupportTickets = async () => {
    try {
      setSupportLoading(true);
      setSupportError("");
      const resp: any = await Fetch(
        "/api/support/tickets?limit=5&sortDir=desc",
        {},
        8000,
        true,
        false
      );
      const ticketPayload = resp?.data;
      const tickets =
        ticketPayload?.result || (Array.isArray(ticketPayload) ? ticketPayload : []);
      setSupportTickets(tickets);
    } catch (err) {
      setSupportError(
        err instanceof Error ? err.message : "Unable to load support tickets"
      );
      setSupportTickets([]);
    } finally {
      setSupportLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(startDate, endDate);
  }, [startDate, endDate]);

  useEffect(() => {
    fetchSupportTickets();
  }, []);

  const getCombinedChartData = () => {
    if (!data) return [];

    const start = new Date(startDate);
    const end = new Date(endDate);
    const daysDiff =
      Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const completeData: Array<any> = [];

    const mapFromSeries = (series: GraphData[]) =>
      new Map(series.map((item) => [item._id, item.count]));

    const usersMap = mapFromSeries(data.graphs.users);
    const influencersMap = mapFromSeries(data.graphs.influencers);
    const educatorsMap = mapFromSeries(data.graphs.educators);
    const brandsMap = mapFromSeries(data.graphs.brands);
    const videographersMap = mapFromSeries(data.graphs.videographers || []);

    for (let i = 0; i < daysDiff; i++) {
      const currentDate = new Date(start);
      currentDate.setDate(start.getDate() + i);
      const dateStr = currentDate.toISOString().split("T")[0];
      const displayDate = currentDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      completeData.push({
        date: dateStr,
        displayDate,
        users: usersMap.get(dateStr) || 0,
        influencers: influencersMap.get(dateStr) || 0,
        educators: educatorsMap.get(dateStr) || 0,
        brands: brandsMap.get(dateStr) || 0,
        videographers: videographersMap.get(dateStr) || 0,
        total:
          (usersMap.get(dateStr) || 0) +
          (influencersMap.get(dateStr) || 0) +
          (educatorsMap.get(dateStr) || 0) +
          (brandsMap.get(dateStr) || 0) +
          (videographersMap.get(dateStr) || 0),
      });
    }

    return completeData;
  };

  const combinedChartData = useMemo(
    () => getCombinedChartData(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, startDate, endDate]
  );

  const formatStatusData = (statusArray: StatusData[]) => {
    return statusArray.map((item) => {
      const raw = item._id ?? "Unknown";
      const pretty =
        raw && raw !== "null"
          ? raw.charAt(0).toUpperCase() + raw.slice(1).replace("_", " ")
          : "Unknown";
      return {
        name: pretty,
        value: item.count,
        color: STATUS_COLORS[item._id || ""] || CHART_COLORS.slate,
        count: item.count,
      };
    });
  };

  const prettifyStatus = (raw?: string | null) => {
    if (!raw) return "Unknown";
    const cleaned = raw.replace(/_/g, " ");
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  };

  const formatDate = (value?: string) => {
    if (!value) return "No timestamp";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "No timestamp";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const userStatusData = data
    ? formatStatusData(data.userStatusBreakdown.statuses)
    : [];
  const verificationData = data
    ? formatStatusData(data.userStatusBreakdown.verification)
    : [];
  const influencerStatusData = data
    ? formatStatusData(data.influencerStatusBreakdown)
    : [];
  // const educatorStatusData = data
  //   ? formatStatusData(data.educatorStatusBreakdown)
  //   : [];
  const brandStatusData = data
    ? formatStatusData(data.brandStatusBreakdown)
    : [];
  const videographerStatusData = data
    ? formatStatusData(data.videographerStatusBreakdown || [])
    : [];
  // const barterCampaignData = data?.barter?.campaignStatus
  //   ? formatStatusData(data.barter.campaignStatus)
  //   : [];
  // const barterAssignmentData = data?.barter?.assignmentStatus
  //   ? formatStatusData(data.barter.assignmentStatus)
  //   : [];
  const shipmentStatusData = data?.shipments?.statusBreakdown
    ? formatStatusData(data.shipments.statusBreakdown)
    : [];
  // const recentShipments = data?.shipments?.recent ?? [];

  const sumCounts = (arr: StatusData[]) =>
    arr.reduce((sum, item) => sum + (item?.count || 0), 0);
  const sumFormattedValues = (arr: Array<{ value: number }>) =>
    arr.reduce((sum, item) => sum + (item?.value || 0), 0);
  const statusValue = (arr: StatusData[] | undefined, key: string) =>
    arr?.find((item) => item._id === key)?.count || 0;

  const trendFromSeries = (series: GraphData[]) => {
    if (!series || !series.length) return 0;
    const sorted = [...series].sort(
      (a, b) => new Date(a._id).getTime() - new Date(b._id).getTime()
    );
    const first = sorted[0]?.count || 0;
    const last = sorted[sorted.length - 1]?.count || 0;
    if (first === 0) return last > 0 ? 100 : 0;
    return ((last - first) / first) * 100;
  };

  const avgDaily =
    combinedChartData.length > 0
      ? Math.round(
          combinedChartData.reduce((sum, item) => sum + item.total, 0) /
            combinedChartData.length
        )
      : 0;

  const bestDay = combinedChartData.reduce(
    (best, item) => {
      if (item.total > best.value) {
        return { label: item.displayDate, value: item.total };
      }
      return best;
    },
    { label: "", value: 0 }
  );

  const verifiedTotal = sumCounts(data?.userStatusBreakdown.verification || []);
  const verifiedCount =
    data?.userStatusBreakdown.verification.find(
      (item) => item._id === "verified"
    )?.count || 0;
  const verificationRate = verifiedTotal
    ? Math.round((verifiedCount / verifiedTotal) * 100)
    : 0;

  const activeInfluencers =
    data?.influencerStatusBreakdown.find((item) => item._id === "active")
      ?.count || 0;
  const activeBrands =
    data?.brandStatusBreakdown.find((item) => item._id === "active")?.count ||
    0;
  // const totalBarterCampaigns = sumFormattedValues(barterCampaignData);
  // const totalBarterAssignments = sumFormattedValues(barterAssignmentData);
  const totalShipments = sumFormattedValues(shipmentStatusData);
  const supportOpen =
    supportTickets.filter((ticket) =>
      ["open", "in_progress", "re_assigned", "queued"].includes(
        (ticket.status || "").toLowerCase()
      )
    ).length || 0;
  const supportResolved =
    supportTickets.filter((ticket) =>
      ["resolved", "closed"].includes((ticket.status || "").toLowerCase())
    ).length || 0;
  const supportHighPriority =
    supportTickets.filter(
      (ticket) => (ticket.priority || "").toLowerCase() === "high"
    ).length || 0;

  const statusBarData = [
    {
      name: "Users",
      active: statusValue(data?.userStatusBreakdown.statuses, "active"),
      pending:
        statusValue(data?.userStatusBreakdown.statuses, "pending") +
        statusValue(data?.userStatusBreakdown.statuses, "pending_verification"),
      suspended: statusValue(data?.userStatusBreakdown.statuses, "suspended"),
      rejected: statusValue(data?.userStatusBreakdown.statuses, "rejected"),
      approved: statusValue(data?.userStatusBreakdown.statuses, "approved"),
    },
    {
      name: "Influencers",
      active: statusValue(data?.influencerStatusBreakdown, "active"),
      pending: statusValue(data?.influencerStatusBreakdown, "pending"),
      suspended: statusValue(data?.influencerStatusBreakdown, "suspended"),
      rejected: statusValue(data?.influencerStatusBreakdown, "rejected"),
      approved: statusValue(data?.influencerStatusBreakdown, "approved"),
    },
    {
      name: "Brands",
      active: statusValue(data?.brandStatusBreakdown, "active"),
      pending: statusValue(data?.brandStatusBreakdown, "pending"),
      suspended: statusValue(data?.brandStatusBreakdown, "suspended"),
      rejected: statusValue(data?.brandStatusBreakdown, "rejected"),
      approved: statusValue(data?.brandStatusBreakdown, "approved"),
    },
    {
      name: "Videographers",
      active: statusValue(data?.videographerStatusBreakdown, "active"),
      pending: statusValue(data?.videographerStatusBreakdown, "pending"),
      suspended: statusValue(data?.videographerStatusBreakdown, "suspended"),
      rejected: statusValue(data?.videographerStatusBreakdown, "rejected"),
      approved: statusValue(data?.videographerStatusBreakdown, "approved"),
    },
  ];

  const totalGrowth =
    combinedChartData.length > 1
      ? trendFromSeries(
          combinedChartData.map((item) => ({
            _id: item.date,
            count: item.total,
          }))
        )
      : 0;

  const statCards = data
    ? [
        {
          title: "Total Users",
          value: data.summary.totalUsers,
          change: trendFromSeries(data.graphs.users),
          badge: "Community reach",
          gradient: "from-[#7c3aed] via-[#9333ea] to-[#22d3ee]",
        },
        {
          title: "Influencers",
          value: data.summary.totalInfluencers,
          change: trendFromSeries(data.graphs.influencers),
          badge: "Talent roster",
          gradient: "from-[#10b981] via-[#34d399] to-[#22d3ee]",
        },
        {
          title: "Videographers",
          value: data.summary.totalVideographers ?? 0,
          change: trendFromSeries(data.graphs.videographers || []),
          badge: "Production bench",
          gradient: "from-[#0ea5e9] via-[#22d3ee] to-[#9333ea]",
        },
        // {
        //   title: "Educators",
        //   value: data.summary.totalEducators,
        //   change: trendFromSeries(data.graphs.educators),
        //   badge: "Subject experts",
        //   gradient: "from-[#f59e0b] via-[#fbbf24] to-[#7c3aed]",
        // },
        {
          title: "Brands",
          value: data.summary.totalBrands,
          change: trendFromSeries(data.graphs.brands),
          badge: "Campaign partners",
          gradient: "from-[#f43f5e] via-[#fb7185] to-[#fbbf24]",
        },
      ]
    : [];

  const LoadingSpinner = () => (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-white/70">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-4 border-t-[#7c3aed]" />
      <p className="text-sm tracking-wide">Loading dashboard intelligence...</p>
    </div>
  );

  if (loading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className="m-6 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-6 py-5 text-rose-50">
        <h3 className="text-lg font-semibold">Error</h3>
        <p className="mt-1 text-sm text-rose-100/80">{error}</p>
        <button
          onClick={() => fetchDashboardData(startDate, endDate)}
          className="mt-4 inline-flex items-center justify-center rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-400"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="m-6 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-6 py-5 text-amber-50">
        <h3 className="text-lg font-semibold">No Data</h3>
        <p className="mt-1 text-sm text-amber-100/80">
          Unable to load dashboard data.
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050812] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(124,58,237,0.25),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(14,165,233,0.22),transparent_30%),radial-gradient(circle_at_50%_80%,rgba(244,63,94,0.18),transparent_30%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.04),rgba(255,255,255,0)_35%,rgba(255,255,255,0.04)_70%,rgba(255,255,255,0)_90%)]" />

      <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.28em] text-white/60">
              Live Ops Command
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Collaboration Intelligence
            </h1>
            <p className="max-w-2xl text-sm text-white/70">
              Monitor onboarding velocity, talent health, and brand activation
              in one backstage console tailored for celebrity & influencer
              programs.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col">
              <label className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                Start
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white shadow-inner outline-none transition focus:border-white/40 focus:ring-2 focus:ring-[#7c3aed]/60"
              />
            </div>
            <div className="flex flex-col">
              <label className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                End
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white shadow-inner outline-none transition focus:border-white/40 focus:ring-2 focus:ring-[#7c3aed]/60"
              />
            </div>
            <button
              onClick={() => fetchDashboardData(startDate, endDate)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#7c3aed] via-[#9333ea] to-[#22d3ee] px-4 text-sm font-semibold text-white shadow-lg shadow-[#7c3aed]/30 transition hover:scale-[1.01]"
            >
              Refresh Window
            </button>
          </div>
        </div>

        <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80 shadow-lg backdrop-blur">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-100">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              System healthy
            </span>
            <span className="text-xs uppercase tracking-[0.18em] text-white/60">
              Avg daily onboarding
            </span>
            <span className="text-base font-semibold text-white">
              {avgDaily} accounts / day
            </span>
            {bestDay.value ? (
              <span className="text-xs text-white/70">
                Peak {bestDay.label}: {bestDay.value} onboardings
              </span>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => (
            <div
              key={card.title}
              className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br p-[1px] shadow-xl"
            >
              <div className="absolute inset-0 opacity-50 blur-xl" />
              <div
                className={`relative h-full rounded-[1rem] bg-gradient-to-br ${card.gradient} p-5`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs uppercase tracking-[0.24em] text-white/70">
                      {card.badge}
                    </p>
                    <h3 className="text-lg font-semibold">{card.title}</h3>
                  </div>
                  <TrendPill value={card.change} />
                </div>
                <div className="mt-4 text-4xl font-semibold leading-none">
                  {card.value}
                </div>
                <p className="mt-2 text-sm text-white/80">vs. start of range</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Avg onboarding/day",
              value: `${avgDaily}`,
              note: "Window average",
            },
            {
              label: "Peak day",
              value: bestDay.value ? `${bestDay.label}` : "No peak",
              note: bestDay.value ? `${bestDay.value} onboardings` : "—",
            },
            {
              label: "Verification pass",
              value: `${verificationRate}%`,
              note: "Approved users",
            },
            {
              label: "Shipments live",
              value: `${totalShipments}`,
              note: "Barter logistics",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 shadow-lg backdrop-blur"
            >
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-semibold text-white">
                {item.value}
              </p>
              <p className="text-xs text-white/60">{item.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <Card
            title="Operational Signal"
            eyebrow="Insight"
            className="lg:col-span-2"
            actions={<TrendPill value={totalGrowth} />}
          >
            <p className="text-sm text-white/70">
              Platform-wide onboarding velocity across users, influencers,
              educators, and brands.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-white/70">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                Total growth window
                <strong className="text-white">
                  {totalGrowth.toFixed(1)}%
                </strong>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                Verification rate
                <strong className="text-white">{verificationRate}%</strong>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                Active influencers
                <strong className="text-white">{activeInfluencers}</strong>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                Active brands
                <strong className="text-white">{activeBrands}</strong>
              </span>
            </div>
          </Card>

          <Card title="Verification Health" eyebrow="Quality Gate">
            <div className="space-y-3 text-sm text-white/70">
              <div className="flex items-center justify-between">
                <span>Verified vs. pending</span>
                <span className="text-base font-semibold text-white">
                  {verificationRate}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0ea5e9] via-[#7c3aed] to-[#f43f5e]"
                  style={{ width: `${verificationRate}%` }}
                />
              </div>
              <p className="text-xs text-white/60">
                Measures how many onboarded accounts cleared verification.
              </p>
            </div>
          </Card>
        </div>

        <Card
          title="Growth Canvas"
          eyebrow="Traffic"
          className="mt-5"
          actions={
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1 text-xs">
              {(["composed", "radial", "area"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setChartType(type)}
                  className={`rounded-full px-3 py-1 font-semibold capitalize transition ${
                    chartType === type
                      ? "bg-white text-slate-900"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          }
        >
          {chartType === "composed" && (
            <ResponsiveContainer width="100%" height={420}>
              <ComposedChart data={combinedChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="displayDate"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                />
                <YAxis tick={{ fill: "#cbd5e1", fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar
                  dataKey="total"
                  fill="url(#totalGradient)"
                  name="Total"
                  radius={[6, 6, 0, 0]}
                />
                <defs>
                  <linearGradient
                    id="totalGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#cbd5e1" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="#475569" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="users"
                  stroke={CHART_COLORS.primary}
                  fillOpacity={0.15}
                  fill={CHART_COLORS.primary}
                  name="Users"
                />
                <Area
                  type="monotone"
                  dataKey="influencers"
                  stroke={CHART_COLORS.success}
                  fillOpacity={0.15}
                  fill={CHART_COLORS.success}
                  name="Influencers"
                />
                <Area
                  type="monotone"
                  dataKey="videographers"
                  stroke={CHART_COLORS.info}
                  fillOpacity={0.15}
                  fill={CHART_COLORS.info}
                  name="Videographers"
                />
                {/* <Area
                  type="monotone"
                  dataKey="educators"
                  stroke={CHART_COLORS.warning}
                  fillOpacity={0.15}
                  fill={CHART_COLORS.warning}
                  name="Educators"
                /> */}
                <Area
                  type="monotone"
                  dataKey="brands"
                  stroke={CHART_COLORS.error}
                  fillOpacity={0.15}
                  fill={CHART_COLORS.error}
                  name="Brands"
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}

          {chartType === "radial" && (
            <ResponsiveContainer width="100%" height={360}>
              <RadialBarChart
                innerRadius="20%"
                outerRadius="90%"
                data={[
                  {
                    name: "Users",
                    value: data.summary.totalUsers,
                    fill: CHART_COLORS.primary,
                  },
                  {
                    name: "Influencers",
                    value: data.summary.totalInfluencers,
                    fill: CHART_COLORS.success,
                  },
                  {
                    name: "Videographers",
                    value: data.summary.totalVideographers ?? 0,
                    fill: CHART_COLORS.info,
                  },
                  // {
                  //   name: "Educators",
                  //   value: data.summary.totalEducators,
                  //   fill: CHART_COLORS.warning,
                  // },
                  {
                    name: "Brands",
                    value: data.summary.totalBrands,
                    fill: CHART_COLORS.error,
                  },
                ]}
                startAngle={180}
                endAngle={0}
              >
                <RadialBar
                  dataKey="value"
                  background
                  cornerRadius={8}
                  label={{ fill: "#e2e8f0", position: "insideStart" }}
                />
                <Legend
                  iconSize={10}
                  layout="vertical"
                  verticalAlign="middle"
                  align="right"
                  wrapperStyle={{ right: 0 }}
                />
                <Tooltip content={<CustomTooltip />} />
              </RadialBarChart>
            </ResponsiveContainer>
          )}

          {chartType === "area" && (
            <ResponsiveContainer width="100%" height={420}>
              <AreaChart data={combinedChartData}>
                <defs>
                  <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={CHART_COLORS.primary}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={CHART_COLORS.primary}
                      stopOpacity={0}
                    />
                  </linearGradient>
                  <linearGradient
                    id="colorInfluencers"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={CHART_COLORS.success}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={CHART_COLORS.success}
                      stopOpacity={0}
                    />
                  </linearGradient>
                  <linearGradient
                    id="colorVideographers"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={CHART_COLORS.info}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={CHART_COLORS.info}
                      stopOpacity={0}
                    />
                  </linearGradient>
                  {/* <linearGradient
                    id="colorEducators"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={CHART_COLORS.warning}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={CHART_COLORS.warning}
                      stopOpacity={0}
                    />
                  </linearGradient> */}
                  <linearGradient id="colorBrands" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={CHART_COLORS.error}
                      stopOpacity={0.8}
                    />
                    <stop
                      offset="95%"
                      stopColor={CHART_COLORS.error}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="displayDate"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                />
                <YAxis tick={{ fill: "#cbd5e1", fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="users"
                  stroke={CHART_COLORS.primary}
                  fillOpacity={1}
                  fill="url(#colorUsers)"
                  name="Users"
                />
                <Area
                  type="monotone"
                  dataKey="influencers"
                  stroke={CHART_COLORS.success}
                  fillOpacity={1}
                  fill="url(#colorInfluencers)"
                  name="Influencers"
                />
                <Area
                  type="monotone"
                  dataKey="videographers"
                  stroke={CHART_COLORS.info}
                  fillOpacity={1}
                  fill="url(#colorVideographers)"
                  name="Videographers"
                />
                {/* <Area
                  type="monotone"
                  dataKey="educators"
                  stroke={CHART_COLORS.warning}
                  fillOpacity={1}
                  fill="url(#colorEducators)"
                  name="Educators"
                /> */}
                <Area
                  type="monotone"
                  dataKey="brands"
                  stroke={CHART_COLORS.error}
                  fillOpacity={1}
                  fill="url(#colorBrands)"
                  name="Brands"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card
          title="Status Landscape"
          eyebrow="Account health"
          className="mt-5"
        >
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={statusBarData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="name" tick={{ fill: "#cbd5e1" }} />
              <YAxis tick={{ fill: "#cbd5e1" }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar
                dataKey="approved"
                stackId="health"
                fill={STATUS_COLORS.approved}
                name="Approved"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="active"
                stackId="health"
                fill={STATUS_COLORS.active}
                name="Active"
              />
              <Bar
                dataKey="pending"
                stackId="health"
                fill={STATUS_COLORS.pending}
                name="Pending"
              />
              <Bar
                dataKey="suspended"
                stackId="health"
                fill={STATUS_COLORS.suspended}
                name="Suspended"
              />
              <Bar
                dataKey="rejected"
                stackId="health"
                fill={STATUS_COLORS.rejected}
                name="Rejected"
              />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Card title="User Status Distribution" eyebrow="Users">
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={userStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(props: any) =>
                    `${props?.name ?? "Unknown"}: ${(
                      (props?.percent ?? 0) * 100
                    ).toFixed(0)}%`
                  }
                  outerRadius={110}
                  innerRadius={40}
                  dataKey="value"
                >
                  {userStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          <Card title="Verification Status" eyebrow="Users">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={verificationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="name" tick={{ fill: "#cbd5e1" }} />
                <YAxis tick={{ fill: "#cbd5e1" }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {verificationData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Card title="Influencer Status" eyebrow="Talent">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={influencerStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(props: any) =>
                    `${((props?.percent ?? 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={90}
                  dataKey="value"
                >
                  {influencerStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          <Card title="Videographer Status" eyebrow="Production">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={videographerStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(props: any) =>
                    `${((props?.percent ?? 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={90}
                  dataKey="value"
                >
                  {videographerStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          <Card title="Brand Status" eyebrow="Partners">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={brandStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(props: any) =>
                    `${((props?.percent ?? 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={90}
                  dataKey="value"
                >
                  {brandStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <Card
          title="Customer Support Desk"
          eyebrow="Tickets & escalations"
          className="mt-5"
          actions={
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
                {supportOpen} open
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
                {supportResolved} resolved
              </span>
              <button
                onClick={fetchSupportTickets}
                className="rounded-full border border-white/20 px-3 py-1 text-xs font-semibold text-white transition hover:border-white/50"
              >
                Refresh
              </button>
            </div>
          }
        >
          <div className="flex flex-wrap items-center gap-3 text-xs text-white/70">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
              High priority {supportHighPriority}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
              Tickets visible {supportTickets.length}
            </span>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/5">
            {supportLoading ? (
              <div className="flex items-center justify-center gap-3 px-4 py-6 text-sm text-white/70">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                Loading tickets...
              </div>
            ) : supportError ? (
              <div className="px-4 py-3 text-sm text-rose-200">{supportError}</div>
            ) : supportTickets.length ? (
              supportTickets.map((ticket) => {
                const statusColor =
                  STATUS_COLORS[(ticket.status || "").toLowerCase()] ||
                  CHART_COLORS.slate;
                const priorityColor =
                  STATUS_COLORS[(ticket.priority || "").toLowerCase()] ||
                  CHART_COLORS.infoLight;
                return (
                  <div
                    key={ticket._id}
                    className="grid grid-cols-4 items-center gap-3 border-b border-white/5 px-4 py-3 text-sm last:border-b-0"
                  >
                    <div>
                      <p className="font-semibold text-white">
                        {ticket.title || "Support ticket"}
                      </p>
                      <p className="text-[11px] text-white/60">
                        {ticket.requesterEmail || "No requester"}
                      </p>
                    </div>
                    <div className="text-white/80">
                      {ticket.assigneeName || "Unassigned"}
                    </div>
                    <div className="flex items-center gap-2 justify-self-end">
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold"
                        style={{
                          color: priorityColor,
                          borderColor: `${priorityColor}55`,
                          backgroundColor: `${priorityColor}15`,
                        }}
                      >
                        {ticket.priority || "Normal"}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold"
                        style={{
                          color: statusColor,
                          borderColor: `${statusColor}55`,
                          backgroundColor: `${statusColor}15`,
                        }}
                      >
                        {prettifyStatus(ticket.status)}
                      </span>
                    </div>
                    <div className="justify-self-end text-[11px] text-white/60">
                      {formatDate(ticket.createdAt)}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="px-4 py-3 text-sm text-white/60">
                No tickets in queue.
              </p>
            )}
          </div>
        </Card>

        {/* <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Card
            title="Barter System"
            eyebrow="Campaign type: barter"
            actions={
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
                {totalBarterCampaigns} campaigns · {totalBarterAssignments}{" "}
                deals
              </span>
            }
          >
            <p className="text-sm text-white/70">
              Track barter-only activations and how far each deal has moved in
              the funnel.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">
                  Campaign status
                </p>
                <div className="mt-2 space-y-2">
                  {barterCampaignData.length ? (
                    barterCampaignData.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                      >
                        <span className="flex items-center gap-2 text-sm text-white/80">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {item.value}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-white/60">
                      No barter campaigns yet.
                    </p>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">
                  Assignment flow
                </p>
                <div className="mt-2 space-y-2">
                  {barterAssignmentData.length ? (
                    barterAssignmentData.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                      >
                        <span className="flex items-center gap-2 text-sm text-white/80">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {item.value}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-white/60">
                      No barter assignments yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </Card>

          <Card
            title="Shipment Tracking"
            eyebrow="Barter logistics"
            actions={
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
                {totalShipments} shipments
              </span>
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              {shipmentStatusData.length ? (
                shipmentStatusData.map((item) => (
                  <span
                    key={item.name}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name} · {item.value}
                  </span>
                ))
              ) : (
                <p className="text-sm text-white/60">No shipments logged.</p>
              )}
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/5">
              {recentShipments.length ? (
                recentShipments.map((item) => {
                  const badgeColor =
                    STATUS_COLORS[item.status] || CHART_COLORS.slate;
                  return (
                    <div
                      key={item._id}
                      className="grid grid-cols-3 gap-3 border-b border-white/5 px-4 py-3 last:border-b-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {item.campaignName || "Campaign"}
                        </p>
                        <p className="text-xs text-white/60">
                          {formatDate(item.createdAt)}
                        </p>
                      </div>
                      <div className="text-sm text-white/80">
                        {item.trackingId || item.awb || "No tracking"}
                      </div>
                      <div className="flex items-center justify-end">
                        <span
                          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold"
                          style={{
                            color: badgeColor,
                            borderColor: `${badgeColor}55`,
                            backgroundColor: `${badgeColor}15`,
                          }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: badgeColor }}
                          />
                          {prettifyStatus(item.status)}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="px-4 py-3 text-sm text-white/60">
                  No shipments recorded for barter deals.
                </p>
              )}
            </div>
          </Card>
        </div> */}
      </div>
    </div>
  );
};

export default HomeDashboard;
