"use client";

import { useEffect, useMemo, useState, type FC, type ReactNode } from "react";
import {
  FaBullhorn,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaCoins,
  FaExclamationTriangle,
  FaFilter,
  FaLayerGroup,
  FaMoneyBillWave,
  FaRedo,
  FaTag,
  FaWallet,
  FaHourglassHalf,
} from "react-icons/fa";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import AuthGuard from "@/components/AuthGuard";
import DateInput from "@/components/input/Date";
import Select from "@/components/input/Select";
import Wrapper from "@/components/common/Wrapper";
import { Fetch } from "@/hooks/apiUtils";
import { endpoints } from "@/data/endpoints";

type CampaignStatus = "" | "draft" | "pending" | "active" | "completed" | "cancelled" | string;
type CampaignType = "" | "paid" | "barter" | "hybrid" | "project_based" | string;
type PaymentStatus = "" | "pending" | "paid" | "refunded" | "failed" | "cancelled" | string;

interface CountItem {
  _id: string | null;
  count: number;
  budget?: number;
}

interface CampaignSummary {
  totalCampaigns: number;
  activeCampaigns: number;
  pendingCampaigns: number;
  completedCampaigns: number;
  cancelledCampaigns: number;
  totalBudget: number;
  totalPlatformFees: number;
  totalCampaignPrice: number;
  paidCommissionCount: number;
  pendingCommissionCount: number;
  paidBudgetCount: number;
  pendingBudgetCount: number;
}

interface CampaignRow {
  _id: string;
  name: string;
  description?: string;
  status: CampaignStatus;
  campaignType: CampaignType;
  audienceScope?: string;
  followerRange?: string;
  budget: number;
  paymentDetails?: {
    currency?: string;
    status?: PaymentStatus;
  };
  deliverables?: {
    reelsCount?: number;
    storiesCount?: number;
    postsCount?: number;
    videosCount?: number;
  };
  createdAt: string;
  startDate?: string;
  endDate?: string;
  updatedAt?: string;
}

interface TimelinePoint {
  _id: string;
  totalBudget: number;
  platformFees: number;
}

interface CampaignOverviewPayload {
  summary?: CampaignSummary;
  statusCounts?: CountItem[];
  typeCounts?: CountItem[];
  paymentStatusCounts?: CountItem[];
  campaigns?: CampaignRow[];
  recentCampaigns?: CampaignRow[];
  campaignTimeline?: TimelinePoint[];
}

interface CampaignOverviewResponse {
  success: boolean;
  data?: CampaignOverviewPayload;
  message?: string;
}

interface GlassCardProps {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const GlassCard: FC<GlassCardProps> = ({
  title,
  eyebrow,
  children,
  className = "",
}) => (
  <div
    className={`group relative overflow-hidden rounded-3xl border border-slate-700/80 bg-slate-900/65 p-5 shadow-2xl shadow-slate-950/60 backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-indigo-950/50 ${className}`}
  >
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_0%,rgba(129,140,248,0.20),transparent_35%),radial-gradient(circle_at_90%_0%,rgba(56,189,248,0.20),transparent_40%),radial-gradient(circle_at_0%_100%,rgba(15,23,42,0.25),transparent_40%)] opacity-90" />
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-indigo-900/25" />
    <div className="relative">
      {eyebrow ? (
        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-300/70">
          {eyebrow}
        </p>
      ) : null}
      <h3 className="mt-1 text-lg font-semibold text-slate-50">{title}</h3>
      <div className="mt-4">{children}</div>
    </div>
  </div>
);

const StatCard: FC<{
  label: string;
  value: string;
  hint: string;
  icon: FC<{ className?: string }>;
}> = ({ label, value, hint, icon: Icon }) => (
  <div className="rounded-3xl border border-slate-700/80 bg-slate-900/65 p-5 shadow-lg shadow-slate-950/50 backdrop-blur-xl">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-300/60">
          {label}
        </p>
        <div className="mt-2 text-3xl font-semibold text-slate-50">{value}</div>
        <p className="mt-1 text-sm text-slate-300/70">{hint}</p>
      </div>
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-200 ring-1 ring-inset ring-indigo-400/25">
        <Icon className="h-5 w-5" />
      </div>
    </div>
  </div>
);

const CampaignOverviewPage: FC = () => {
  const formType = "Campaign Overview";

  const [payload, setPayload] = useState<CampaignOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<CampaignStatus>("");
  const [typeFilter, ] = useState<CampaignType>("");
  const [dateRange, setDateRange] = useState(() => {
    const end = new globalThis.Date();
    const start = new globalThis.Date();
    start.setDate(start.getDate() - 30);
    return {
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
    };
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const url = `${endpoints[formType]?.url}?startDate=${dateRange.startDate}&endDate=${dateRange.endDate}`;
      const resp = (await Fetch(url, {}, 8000, true, false)) as CampaignOverviewResponse;

      if (resp?.success && resp?.data) {
        setPayload(resp.data);
        return;
      }

      throw new Error(resp?.message || "Unable to fetch campaign overview.");
    } catch (err: unknown) {
      console.error("Campaign overview fetch error:", err);
      setError(err instanceof Error ? err.message : "Unexpected error while loading analytics.");
      setPayload(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange.startDate, dateRange.endDate]);

  const campaigns = useMemo(() => {
    const source = payload?.campaigns ?? payload?.recentCampaigns ?? [];
    return source
      .filter((campaign) => (statusFilter ? campaign.status === statusFilter : true))
      .filter((campaign) => (typeFilter ? campaign.campaignType === typeFilter : true));
  }, [payload?.campaigns, payload?.recentCampaigns, statusFilter, typeFilter]);

  const statusCounts = useMemo(
    () =>
      (payload?.statusCounts ?? []).map((item) => ({
        name: item._id || "unknown",
        value: item.count || 0,
      })),
    [payload?.statusCounts],
  );

  const typeCounts = useMemo(
    () =>
      (payload?.typeCounts ?? []).map((item) => ({
        name: item._id || "unknown",
        value: item.count || 0,
        budget: item.budget || 0,
      })),
    [payload?.typeCounts],
  );

  const paymentCounts = useMemo(
    () =>
      (payload?.paymentStatusCounts ?? []).map((item) => ({
        name: item._id || "unknown",
        value: item.count || 0,
      })),
    [payload?.paymentStatusCounts],
  );

  const timeline = useMemo(
    () =>
      (payload?.campaignTimeline ?? []).map((item) => ({
        date: item._id,
        budget: item.totalBudget || 0,
        fees: item.platformFees || 0,
      })),
    [payload?.campaignTimeline],
  );

  const summary = payload?.summary ?? {
    totalCampaigns: 0,
    activeCampaigns: 0,
    pendingCampaigns: 0,
    completedCampaigns: 0,
    cancelledCampaigns: 0,
    totalBudget: 0,
    totalPlatformFees: 0,
    totalCampaignPrice: 0,
    paidCommissionCount: 0,
    pendingCommissionCount: 0,
    paidBudgetCount: 0,
    pendingBudgetCount: 0,
  };

  const summaryCards = [
    {
      label: "Total Campaigns",
      value: summary.totalCampaigns.toLocaleString(),
      hint: "Campaigns in the selected range",
      icon: FaBullhorn,
    },
    {
      label: "Total Budget",
      value: money.format(summary.totalBudget || 0),
      hint: "Sum of all campaign budgets",
      icon: FaWallet,
    },
    {
      label: "Platform Fees",
      value: money.format(summary.totalPlatformFees || 0),
      hint: "Estimated admin commission",
      icon: FaCoins,
    },
    {
      label: "Campaign Price",
      value: money.format(summary.totalCampaignPrice || 0),
      hint: "Budget + platform fee",
      icon: FaMoneyBillWave,
    },
    {
      label: "Paid Commissions",
      value: summary.paidCommissionCount.toLocaleString(),
      hint: "Commission already paid",
      icon: FaCheckCircle,
    },
    {
      label: "Pending Payments",
      value: (summary.pendingCommissionCount + summary.pendingBudgetCount).toLocaleString(),
      hint: "Commission or budget still open",
      icon: FaHourglassHalf,
    },
  ];

  const emptyState =
    !loading &&
    !error &&
    campaigns.length === 0 &&
    statusCounts.length === 0 &&
    typeCounts.length === 0 &&
    paymentCounts.length === 0 &&
    timeline.length === 0;

  const formatDate = (value?: string) => {
    if (!value) return "-";
    return new globalThis.Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const badgeClass = (status: string) => {
    const normalized = String(status || "").toLowerCase();
    if (normalized === "active" || normalized === "paid" || normalized === "completed") {
      return "border-emerald-400/30 bg-emerald-400/10 text-emerald-100";
    }
    if (normalized === "pending") {
      return "border-amber-400/30 bg-amber-400/10 text-amber-100";
    }
    if (normalized === "cancelled" || normalized === "refunded" || normalized === "failed") {
      return "border-rose-400/30 bg-rose-400/10 text-rose-100";
    }
    return "border-slate-500/30 bg-slate-500/10 text-slate-200";
  };

  return (
    <AuthGuard>
      <Wrapper>
        <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#1e293b_0,_#020617_42%,_#000_100%)] px-5 text-slate-50">
          <div className="flex flex-col gap-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Campaign Analytics
                </div>
                <h1 className="mt-3 text-3xl font-semibold tracking-tight">
                  Campaign Overview
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-300/80">
                  Review campaign budgets, platform fees, total campaign price, and payment progress for the selected date range.
                </p>
              </div>

              <div className="flex min-w-[280px] flex-col gap-2 rounded-3xl border border-slate-700/70 bg-slate-900/55 p-4 shadow-xl shadow-slate-950/50 backdrop-blur-xl">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                  <FaCalendarAlt className="text-cyan-200" />
                  Date Range
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <DateInput
                    field={{ name: "start", label: "", value: dateRange.startDate }}
                    handleInputChange={(e) =>
                      setDateRange((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                    className="bg-slate-800/70 !text-white border-slate-600 px-4"
                  />
                  <DateInput
                    field={{ name: "end", label: "", value: dateRange.endDate }}
                    handleInputChange={(e) =>
                      setDateRange((prev) => ({ ...prev, endDate: e.target.value }))
                    }
                    className="bg-slate-800/70 !text-white border-slate-600 px-4"
                  />
                </div>
                {error ? (
                  <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-50">
                    <FaExclamationTriangle className="mt-0.5 shrink-0" />
                    <div className="space-y-2">
                      <div>{error}</div>
                      <button
                        type="button"
                        onClick={() => void fetchData()}
                        className="inline-flex items-center gap-2 rounded-full bg-rose-400/20 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-rose-50 transition hover:bg-rose-400/30"
                      >
                        <FaRedo className="h-3 w-3" />
                        Retry
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {summaryCards.map((card) => (
                <StatCard key={card.label} {...card} />
              ))}
            </div>

           

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <GlassCard title="Campaign Status" eyebrow="Current distribution" className="xl:col-span-1">
                <div className="h-72">
                  {loading ? (
                    <div className="flex h-full items-center justify-center">
                      <div className="h-8 w-40 animate-pulse rounded-full bg-slate-700/60" />
                    </div>
                  ) : statusCounts.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusCounts}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis dataKey="name" stroke="#e2e8f0" tick={{ fontSize: 11 }} />
                        <YAxis stroke="#e2e8f0" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            background: "rgba(15,23,42,0.98)",
                            border: "1px solid rgba(148,163,184,0.55)",
                            borderRadius: 14,
                            color: "#e2e8f0",
                          }}
                          labelStyle={{ color: "#e2e8f0" }}
                        />
                        <Bar dataKey="value" fill="#38bdf8" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-300/80">
                      No status data available for this range.
                    </div>
                  )}
                </div>
              </GlassCard>

              <GlassCard title="Campaign Type" eyebrow="Budget split" className="xl:col-span-1">
                <div className="h-72">
                  {loading ? (
                    <div className="flex h-full items-center justify-center">
                      <div className="h-8 w-40 animate-pulse rounded-full bg-slate-700/60" />
                    </div>
                  ) : typeCounts.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={typeCounts}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis dataKey="name" stroke="#e2e8f0" tick={{ fontSize: 11 }} />
                        <YAxis stroke="#e2e8f0" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            background: "rgba(15,23,42,0.98)",
                            border: "1px solid rgba(148,163,184,0.55)",
                            borderRadius: 14,
                            color: "#e2e8f0",
                          }}
                          labelStyle={{ color: "#e2e8f0" }}
                        />
                        <Legend />
                        <Bar dataKey="value" fill="#a78bfa" radius={[8, 8, 0, 0]} name="Campaigns" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-300/80">
                      No campaign type data available.
                    </div>
                  )}
                </div>
              </GlassCard>

              <GlassCard title="Budget vs Fees" eyebrow="Daily trend" className="xl:col-span-1">
                <div className="h-72">
                  {loading ? (
                    <div className="flex h-full items-center justify-center">
                      <div className="h-8 w-40 animate-pulse rounded-full bg-slate-700/60" />
                    </div>
                  ) : timeline.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={timeline}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis dataKey="date" stroke="#e2e8f0" tick={{ fontSize: 11 }} />
                        <YAxis stroke="#e2e8f0" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            background: "rgba(15,23,42,0.98)",
                            border: "1px solid rgba(148,163,184,0.55)",
                            borderRadius: 14,
                            color: "#e2e8f0",
                          }}
                          labelStyle={{ color: "#e2e8f0" }}
                        />
                        <Legend />
                        <Area type="monotone" dataKey="budget" stroke="#38bdf8" fill="#38bdf822" name="Budget" />
                        <Area type="monotone" dataKey="fees" stroke="#f59e0b" fill="#f59e0b22" name="Platform Fees" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-300/80">
                      No budget timeline available.
                    </div>
                  )}
                </div>
              </GlassCard>
            </div>

            {/* <GlassCard title="Payment Snapshot" eyebrow="Commission and budget state">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {paymentCounts.length ? (
                  paymentCounts.map((item) => (
                    <div
                      key={item.name}
                      className={`rounded-2xl border px-4 py-3 text-sm ${badgeClass(item.name)}`}
                    >
                      <div className="text-[11px] uppercase tracking-[0.2em] opacity-70">
                        {item.name.replace(/_/g, " ")}
                      </div>
                      <div className="mt-1 text-2xl font-semibold">{item.value}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-slate-300/80">No payment status data yet.</div>
                )}
              </div>
            </GlassCard> */}

            <GlassCard title="Recent Campaigns" eyebrow="Budget, fees, and payment status">
              <div className="flex items-center gap-2 mb-2 text-sm font-medium text-slate-100">
                <FaFilter className="text-cyan-200" />
                 Campaign Status: 
                 <div className="flex flex-wrap gap-3">
                
                <Select
                  field={{
                    name: "statusFilter",
                    label: "",
                    value: statusFilter,
                    options: [
                      { value: "", label: "All Statuses" },
                      { value: "draft", label: "Draft" },
                      { value: "pending", label: "Pending" },
                      { value: "active", label: "Active" },
                      { value: "completed", label: "Completed" },
                      { value: "cancelled", label: "Cancelled" },
                    ],
                  }}
                  handleInputChange={(e) =>
                    setStatusFilter(e.target.value as CampaignStatus)
                  }
                  className="min-w-[180px] bg-slate-800/70 !text-white border-slate-600 px-4"
                />
               
              </div>
              </div>
              
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-24 animate-pulse rounded-2xl border border-slate-700/80 bg-slate-800/60"
                    />
                  ))}
                </div>
              ) : campaigns.length ? (
                <div className="space-y-3">
                  {campaigns.map((campaign) => (
                    <div
                      key={campaign._id}
                      className="rounded-2xl border border-slate-700/80 bg-slate-900/70 p-4 shadow-sm shadow-slate-950/40"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-base font-semibold text-slate-50">
                              {campaign.name}
                            </h4>
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] uppercase tracking-[0.18em] ${badgeClass(campaign.status)}`}>
                              {campaign.status || "unknown"}
                            </span>
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] uppercase tracking-[0.18em] ${badgeClass(campaign.campaignType)}`}>
                              {campaign.campaignType || "unknown"}
                            </span>
                          </div>
                          <p className="max-w-4xl text-sm text-slate-300/80">
                            {campaign.description || "No description provided."}
                          </p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-300/80">
                            <span className="inline-flex items-center gap-1">
                              <FaTag className="text-cyan-200" />
                              Scope: {campaign.audienceScope || "n/a"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <FaClock className="text-cyan-200" />
                              Created {formatDate(campaign.createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <FaLayerGroup className="text-cyan-200" />
                              Followers: {campaign.followerRange || "n/a"}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-right sm:grid-cols-4">
                          <div>
                            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-300/60">
                              Budget
                            </div>
                            <div className="mt-1 text-base font-semibold text-slate-50">
                              {money.format(campaign.budget || 0)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-300/60">
                              Payment
                            </div>
                            <div className={`mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] uppercase tracking-[0.18em] ${badgeClass(campaign.paymentDetails?.status || "pending")}`}>
                              {campaign.paymentDetails?.status || "pending"}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-300/60">
                              Deliverables
                            </div>
                            <div className="mt-1 text-base font-semibold text-slate-50">
                              R {campaign.deliverables?.reelsCount || 0} / S {campaign.deliverables?.storiesCount || 0}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-300/60">
                              Deliverables
                            </div>
                            <div className="mt-1 text-base font-semibold text-slate-50">
                              P {campaign.deliverables?.postsCount || 0} / V {campaign.deliverables?.videosCount || 0}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em]">
                        <span className="rounded-full border border-slate-600/50 bg-slate-800/60 px-2.5 py-1 text-slate-200">
                          Timeline {formatDate(campaign.startDate)} to {formatDate(campaign.endDate)}
                        </span>
                        <span className="rounded-full border border-slate-600/50 bg-slate-800/60 px-2.5 py-1 text-slate-200">
                          Updated {formatDate(campaign.updatedAt)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-700/80 bg-slate-900/70 px-5 py-8 text-center text-sm text-slate-300/80">
                  No campaign data for this range or filter.
                </div>
              )}
            </GlassCard>

            {emptyState ? (
              <div className="rounded-3xl border border-slate-700/70 bg-slate-900/70 px-6 py-8 text-center text-slate-200 shadow-xl shadow-slate-950/50">
                <p className="text-sm">
                  No analytics are available for the selected range. Try a wider date range or a different status/type filter.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </Wrapper>
    </AuthGuard>
  );
};

export default CampaignOverviewPage;
