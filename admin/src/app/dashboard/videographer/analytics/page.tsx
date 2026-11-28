"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import {
  Pie,
  Bar,
  Area,
  XAxis,
  YAxis,
  Legend,
  Tooltip,
  PieChart,
  BarChart,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { useMemo } from "react";

const StatCard = ({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: string;
}) => (
  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-sm backdrop-blur">
    <p className="text-xs uppercase tracking-[0.2em] text-white/60">{label}</p>
    <p className={`mt-2 text-3xl font-semibold ${accent ?? "text-white"}`}>
      {value}
    </p>
  </div>
);

const Page: React.FC = () => {
  const formType = "Videographer_admin";
const { data, loading, error } = useFetch(endpoints[formType]?.url);

// FIXED: memoized list
const list = useMemo(() => {
  return (data?.data?.result as any[]) || [];
}, [data]);


  const statusCounts = useMemo(
    () =>
      list.reduce<Record<string, number>>((acc, item) => {
        const status = String(item?.status || "unknown").toLowerCase();
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {}),
    [list]
  );

  const totalEarned = useMemo(
    () => list.reduce((acc, item) => acc + (item?.earnings?.released || 0), 0),
    [list]
  );
  const totalPending = useMemo(
    () => list.reduce((acc, item) => acc + (item?.earnings?.pending || 0), 0),
    [list]
  );

  const skillEntries = useMemo(() => {
    const topSkills = list
      .flatMap((item) => item?.skills || [])
      .reduce<Record<string, number>>((acc, skill) => {
        acc[skill] = (acc[skill] || 0) + 1;
        return acc;
      }, {});
    return Object.entries(topSkills)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [list]);

  const statusChartData = useMemo(
    () =>
      ["approved", "pending", "rejected", "suspended"].map((status) => ({
        name: status,
        value: statusCounts[status] || 0,
      })),
    [statusCounts]
  );

  const earningsByStatus = useMemo(
    () =>
      ["approved", "pending", "rejected", "suspended"].map((status) => {
        const filtered = list.filter(
          (item) => String(item.status || "").toLowerCase() === status
        );
        return {
          status,
          released: filtered.reduce(
            (acc, item) => acc + (item?.earnings?.released || 0),
            0
          ),
          pending: filtered.reduce(
            (acc, item) => acc + (item?.earnings?.pending || 0),
            0
          ),
        };
      }),
    [list]
  );

  const signupTrend = useMemo(() => {
    const counts: Record<string, number> = {};
    list.forEach((item) => {
      const dateStr = item?.createdAt
        ? new Date(item.createdAt).toISOString().slice(0, 10)
        : "Unknown";
      counts[dateStr] = (counts[dateStr] || 0) + 1;
    });
    return Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, value]) => ({
        date,
        value,
      }));
  }, [list]);

  const showLoader = loading && !data && !error;

  if (showLoader) {
    return (
      <AuthGuard>
        <Wrapper>
          <div className="flex h-[60vh] items-center justify-center">
            <Loader />
          </div>
        </Wrapper>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <Wrapper>
        <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#0b1021] via-[#0f172a] to-[#0b1226] text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.22),transparent_40%),radial-gradient(circle_at_80%_0%,rgba(236,72,153,0.2),transparent_35%),radial-gradient(circle_at_40%_90%,rgba(16,185,129,0.2),transparent_45%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.05),rgba(255,255,255,0)_40%,rgba(255,255,255,0.05)_70%,rgba(255,255,255,0)_90%)]" />

          <div className="relative space-y-6 px-2 py-4 sm:px-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-indigo-100">
                  Videographer Intelligence
                </p>
                <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Production Network Analytics
                </h1>
                <p className="max-w-2xl text-sm text-white/70">
                  Track approvals, skills, and earnings momentum across the
                  videographer roster.
                </p>
              </div>
              {error && (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100 shadow-lg">
                  Failed to load analytics.
                </div>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Total Videographers" value={list.length} />
              <StatCard
                label="Approved"
                value={statusCounts["approved"] || 0}
                accent="text-emerald-300"
              />
              <StatCard
                label="Pending"
                value={statusCounts["pending"] || 0}
                accent="text-amber-300"
              />
              <StatCard
                label="Suspended/Rejected"
                value={
                  (statusCounts["suspended"] || 0) +
                  (statusCounts["rejected"] || 0)
                }
                accent="text-rose-300"
              />
              <StatCard
                label="Earnings Released"
                value={`₹${totalEarned.toLocaleString()}`}
                accent="text-sky-300"
              />
              <StatCard
                label="Earnings Pending"
                value={`₹${totalPending.toLocaleString()}`}
                accent="text-amber-200"
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">
                      Onboarding velocity
                    </p>
                    <h3 className="text-lg font-semibold">Signups by Day</h3>
                  </div>
                </div>
                <div className="mt-3 h-64">
                  {signupTrend.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={signupTrend}>
                        <defs>
                          <linearGradient
                            id="vidSignups"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#a78bfa"
                              stopOpacity={0.8}
                            />
                            <stop
                              offset="95%"
                              stopColor="#a78bfa"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis
                          dataKey="date"
                          tick={{ fill: "#cbd5e1", fontSize: 12 }}
                        />
                        <YAxis tick={{ fill: "#cbd5e1", fontSize: 12 }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke="#a78bfa"
                          fillOpacity={1}
                          fill="url(#vidSignups)"
                          name="Signups"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-white/70">
                      No signup trend available.
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">
                  Status mix
                </p>
                <h3 className="text-lg font-semibold">Breakdown</h3>
                <div className="mt-3 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                        label={(entry) => `${entry.name}: ${entry.value}`}
                      />
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">
                  Earnings by status
                </p>
                <h3 className="text-lg font-semibold">Released vs Pending</h3>
                <div className="mt-3 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={earningsByStatus}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="status" tick={{ fill: "#cbd5e1" }} />
                      <YAxis tick={{ fill: "#cbd5e1" }} />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="released"
                        stackId="earn"
                        fill="#38bdf8"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="pending"
                        stackId="earn"
                        fill="#fbbf24"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">
                  Top skills
                </p>
                <h3 className="text-lg font-semibold">Capability heat</h3>
                {skillEntries.length === 0 ? (
                  <p className="mt-4 text-sm text-white/70">
                    No skills submitted yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2">
                    {skillEntries.map(([skill, count]) => (
                      <div
                        key={skill}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
                      >
                        <span className="text-white/80">{skill}</span>
                        <span className="rounded-full bg-white/10 px-2 py-1 text-xs font-semibold text-white">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Wrapper>
    </AuthGuard>
  );
};

export default Page;
