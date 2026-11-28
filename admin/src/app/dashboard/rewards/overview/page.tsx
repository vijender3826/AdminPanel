"use client";

import { useMemo } from "react";
import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Wrapper from "@/components/common/Wrapper";
import {
  FaGem,
  FaGift,
  FaBolt,
  FaFire,
  FaStar,
  FaUsers,
  FaCoins,
  FaCrown,
  FaTrophy,
  FaGamepad,
  FaChartLine,
  FaExclamationTriangle,
} from "react-icons/fa";

interface GlassCardProps {
  glow?: boolean;
  className?: string;
  children: React.ReactNode;
}

interface StatCardProps {
  icon: any;
  label: string;
  glow?: boolean;
  change?: number;
  loading?: boolean;
  trend?: "up" | "down";
  value: number | string;
}

interface GameData {
  _id: string;
  plays: number;
  coins: number;
}

interface GameCardProps {
  game: GameData;
  rank: number;
}

interface UserData {
  userName?: string;
  _id: string;
  coins: number;
  streak?: number;
}

interface LeaderboardCardProps {
  user: UserData;
  rank: number;
}

interface VoucherTileProps {
  label: string;
  count: number;
  index: number;
}

import {
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  Legend,
} from "recharts";

const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = "",
  glow = false,
}) => (
  <div
    className={`relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-slate-900/90 to-slate-950/90 p-6 shadow-2xl backdrop-blur-xl ${className} ${
      glow ? "shadow-purple-500/20" : ""
    }`}
  >
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(139,92,246,0.08),transparent_40%),radial-gradient(circle_at_80%_80%,rgba(236,72,153,0.06),transparent_50%)]" />
    <div className="relative">{children}</div>
  </div>
);

const StatCard: React.FC<StatCardProps> = ({
  icon: Icon,
  label,
  value,
  change,
  trend = "up",
  glow = false,
  loading = false,
}) => (
  <GlassCard glow={glow}>
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <div className="flex items-center gap-2 text-slate-400 text-sm font-medium mb-2">
          <Icon className="text-purple-400" />
          {label}
        </div>
        <div className="text-3xl font-bold text-white mb-1">
          {loading
            ? "..."
            : typeof value === "number"
            ? value.toLocaleString()
            : value}
        </div>
        {change && (
          <div
            className={`flex items-center gap-1 text-sm ${
              trend === "up" ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {trend === "up" ? "↗" : "↘"} {change}% vs last week
          </div>
        )}
      </div>
      <div
        className={`h-14 w-14 rounded-xl bg-gradient-to-br ${
          glow
            ? "from-purple-500/20 to-pink-500/20 shadow-lg shadow-purple-500/30"
            : "from-purple-500/10 to-pink-500/10"
        } flex items-center justify-center`}
      >
        <Icon className="text-2xl text-purple-300" />
      </div>
    </div>
  </GlassCard>
);

const GameCard: React.FC<GameCardProps> = ({ game, rank }) => {
  const avgPrize = game.coins / game.plays;
  const rankColors = [
    "from-amber-500 to-yellow-500",
    "from-slate-300 to-slate-400",
    "from-amber-600 to-amber-700",
  ];
  const rankColor = rankColors[rank - 1] || "from-purple-500 to-pink-500";

  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <GlassCard className="relative hover:border-purple-500/30 transition-all duration-300">
        <div className="flex items-center gap-4">
          <div
            className={`h-12 w-12 rounded-full bg-gradient-to-br ${rankColor} flex items-center justify-center text-white font-bold text-lg shadow-lg`}
          >
            #{rank}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="text-lg font-bold text-white capitalize">
                {game._id}
              </h4>
              {rank <= 3 && <FaTrophy className="text-amber-400" />}
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-slate-400">
                <FaGamepad className="inline mr-1 text-purple-400" />
                {game.plays?.toLocaleString()} plays
              </span>
              <span className="text-emerald-400 font-semibold">
                <FaCoins className="inline mr-1" />
                {game.coins?.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">
              Avg Prize
            </div>
            <div className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              {Math.round(avgPrize).toLocaleString()}
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};

const LeaderboardCard: React.FC<LeaderboardCardProps> = ({ user, rank }) => {
  const rankIcons = [FaCrown, FaGem, FaStar];
  const RankIcon = rankIcons[rank - 1] || FaBolt;
  const rankGradients = [
    "from-amber-400 to-yellow-500",
    "from-slate-300 to-slate-400",
    "from-amber-600 to-orange-600",
  ];
  const gradient = rankGradients[rank - 1] || "from-purple-500 to-pink-500";

  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="relative flex items-center gap-4 p-4 rounded-xl border border-white/5 bg-gradient-to-r from-slate-900/50 to-slate-950/50 hover:border-purple-500/30 transition-all duration-300">
        <div
          className={`h-12 w-12 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-bold shadow-lg`}
        >
          <RankIcon className="text-lg" />
        </div>
        <div className="flex-1">
          <div className="font-bold text-white text-lg mb-0.5">
            {user.userName || user._id}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-emerald-400 font-semibold">
              <FaCoins className="inline mr-1" />
              {user.coins?.toLocaleString()} coins
            </span>
            {user.streak && (
              <span className="text-orange-400">
                <FaFire className="inline mr-1" />
                {user.streak} day streak
              </span>
            )}
          </div>
        </div>
        <div className="text-3xl font-black text-slate-800">#{rank}</div>
      </div>
    </div>
  );
};

const VoucherTile: React.FC<VoucherTileProps> = ({ label, count, index }) => {
  const colors = [
    "from-emerald-500 to-teal-600",
    "from-amber-500 to-orange-600",
    "from-rose-500 to-pink-600",
  ];
  const icons = [FaGift, FaBolt, FaExclamationTriangle];
  const Icon = icons[index] || FaGift;

  return (
    <div className="relative group">
      <div
        className={`absolute inset-0 bg-gradient-to-br ${colors[index]} rounded-2xl blur-lg opacity-30 group-hover:opacity-50 transition-opacity duration-300`}
      />
      <div
        className={`relative flex flex-col justify-between rounded-2xl bg-gradient-to-br ${colors[index]} text-white p-6 shadow-xl min-h-[140px]`}
      >
        <Icon className="text-3xl mb-2 opacity-90" />
        <div>
          <div className="text-4xl font-black mb-1">
            {count?.toLocaleString()}
          </div>
          <div className="text-sm font-semibold uppercase tracking-wider opacity-90">
            {label}
          </div>
        </div>
      </div>
    </div>
  );
};

const Dashboard: React.FC<{ data?: any; loading?: boolean; error?: any }> = ({
  data,
  loading = false,
  error = null,
}) => {
  const payload = data?.data || {};

  const coinsInCirculation =
    (payload?.totals?.totalCoinsAwarded || 0) -
    (payload?.totals?.totalCoinsSpent || 0);
  // const avgPrizePerSpin =
  //   payload?.topGames?.find((g: any) => g._id === "spin")?.coins /
  //     (payload?.topGames?.find((g: any) => g._id === "spin")?.plays || 1) || 0;

  const topGames = useMemo(() => payload?.topGames || [], [payload?.topGames]);
  const voucherSummary = useMemo(
    () => payload?.voucherSummary || [],
    [payload?.voucherSummary]
  );
  const topEarners = payload?.topEarners || [];
  const coinFlowTrend = useMemo(
    () => payload?.coinFlowTrend || [],
    [payload?.coinFlowTrend]
  );

  const engagementData = useMemo(() => {
    return (payload?.engagementTrend || []).map((e: any) => ({
      name: e._id?.slice(5) || e._id,
      plays: e.plays,
      coins: e.coins,
      users: e.users || 0,
    }));
  }, [payload?.engagementTrend]);

  const coinFlowData = useMemo(
    () =>
      coinFlowTrend.map((c: any) => ({
        date: c._id,
        awarded: c.awarded || 0,
        spent: c.spent || 0,
        circulation: (c.awarded || 0) - (c.spent || 0),
      })),
    [coinFlowTrend]
  );

  const voucherChartData = useMemo(
    () =>
      voucherSummary.map((v: any) => ({
        status: v._id || "unknown",
        count: v.count || 0,
      })),
    [voucherSummary]
  );

  const gameBarData = useMemo(
    () =>
      topGames.map((g: any) => ({
        name: g._id,
        plays: g.plays || 0,
        coins: g.coins || 0,
      })),
    [topGames]
  );

  const percentChange = (series: any[], key: string) => {
    if (!series || series.length < 2) return 0;
    const first = series[0]?.[key] || 0;
    const last = series[series.length - 1]?.[key] || 0;
    if (first === 0) return last > 0 ? 100 : 0;
    return ((last - first) / first) * 100;
  };

  return (
    <AuthGuard>
      <Wrapper>
        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 py-5">
          <div className="mx-auto px-5">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <h1 className="text-4xl font-black text-white mb-2 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Rewards Command Center
                  </h1>
                  <p className="text-slate-400 text-lg">
                    Real-time gaming analytics • Coin economy • Player
                    engagement
                  </p>
                </div>
                {error && (
                  <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-100 border border-rose-500/30">
                    <FaExclamationTriangle /> Failed to load analytics
                  </div>
                )}
              </div>
            </div>

            {/* Top Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard
                icon={FaCoins}
                label="Total Coins Awarded"
                value={payload?.totals?.totalCoinsAwarded || 0}
                change={Number(
                  percentChange(coinFlowData, "awarded").toFixed(1)
                )}
                trend={
                  percentChange(coinFlowData, "awarded") >= 0 ? "up" : "down"
                }
                glow={true}
                loading={loading}
              />
              <StatCard
                icon={FaGift}
                label="Coins Redeemed"
                value={payload?.totals?.totalCoinsSpent || 0}
                change={Number(percentChange(coinFlowData, "spent").toFixed(1))}
                trend={
                  percentChange(coinFlowData, "spent") >= 0 ? "up" : "down"
                }
                loading={loading}
              />
              <StatCard
                icon={FaUsers}
                label="Active Players (30d)"
                value={payload?.activePlayers || 0}
                change={Number(
                  percentChange(engagementData, "plays").toFixed(1)
                )}
                trend={
                  percentChange(engagementData, "plays") >= 0 ? "up" : "down"
                }
                loading={loading}
              />
              <StatCard
                icon={FaChartLine}
                label="Coins in Circulation"
                value={coinsInCirculation}
                change={Number(
                  percentChange(coinFlowData, "circulation").toFixed(1)
                )}
                trend={
                  percentChange(coinFlowData, "circulation") >= 0
                    ? "up"
                    : "down"
                }
                glow={true}
                loading={loading}
              />
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
              {/* Top Games - Takes 2 columns */}
              <div className="xl:col-span-2">
                <GlassCard glow={true}>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <div className="flex items-center gap-2 text-purple-400 text-xs uppercase tracking-widest font-bold mb-1">
                        <FaFire /> Top Performers
                      </div>
                      <h2 className="text-2xl font-black text-white">
                        Gaming Leaderboard
                      </h2>
                    </div>
                    <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                      <FaTrophy className="text-amber-400 text-xl" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    {topGames.slice(0, 5).map((game: any, idx: any) => (
                      <GameCard key={game._id} game={game} rank={idx + 1} />
                    ))}
                    {!topGames.length && !loading && (
                      <div className="text-center py-12 text-slate-500">
                        <FaGamepad className="text-4xl mx-auto mb-3 opacity-30" />
                        <p>No game data available yet</p>
                      </div>
                    )}
                  </div>
                </GlassCard>
              </div>

              {/* Voucher Status */}
              <div>
                <GlassCard>
                  <div className="flex items-center gap-2 text-purple-400 text-xs uppercase tracking-widest font-bold mb-1">
                    <FaGift /> Redemption Hub
                  </div>
                  <h2 className="text-2xl font-black text-white mb-6">
                    Voucher Status
                  </h2>
                  <div className="space-y-4">
                    {voucherSummary.map((stat: any, idx: any) => (
                      <VoucherTile
                        key={stat._id}
                        label={stat._id}
                        count={stat.count}
                        index={idx}
                      />
                    ))}
                    {!voucherSummary.length && !loading && (
                      <div className="text-center py-12 text-slate-500 border border-white/5 rounded-xl">
                        <FaGift className="text-4xl mx-auto mb-3 opacity-30" />
                        <p>No voucher data yet</p>
                      </div>
                    )}
                  </div>
                </GlassCard>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Engagement Trend */}
              <GlassCard glow={true}>
                <div className="flex items-center gap-2 text-purple-400 text-xs uppercase tracking-widest font-bold mb-1">
                  <FaChartLine /> Activity Pulse
                </div>
                <h2 className="text-2xl font-black text-white mb-6">
                  Engagement Trend
                </h2>
                {engagementData.length ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={engagementData}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="colorPlays"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#a78bfa"
                              stopOpacity={0.3}
                            />
                            <stop
                              offset="95%"
                              stopColor="#a78bfa"
                              stopOpacity={0}
                            />
                          </linearGradient>
                          <linearGradient
                            id="colorCoins"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#ec4899"
                              stopOpacity={0.3}
                            />
                            <stop
                              offset="95%"
                              stopColor="#ec4899"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#ffffff0a"
                        />
                        <XAxis
                          dataKey="name"
                          stroke="#94a3b8"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{
                            background: "rgba(15,23,42,0.95)",
                            border: "1px solid rgba(139,92,246,0.3)",
                            borderRadius: "12px",
                            boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                          }}
                          labelStyle={{ color: "#e2e8f0", fontWeight: "bold" }}
                        />
                        <Area
                          type="monotone"
                          dataKey="plays"
                          stroke="#a78bfa"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorPlays)"
                        />
                        <Area
                          type="monotone"
                          dataKey="coins"
                          stroke="#ec4899"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorCoins)"
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-72 flex items-center justify-center border border-white/5 rounded-xl">
                    <div className="text-center text-slate-500">
                      <FaChartLine className="text-4xl mx-auto mb-3 opacity-30" />
                      <p>No engagement data yet</p>
                    </div>
                  </div>
                )}
              </GlassCard>

              {/* Coin Flow */}
              <GlassCard>
                <div className="flex items-center gap-2 text-purple-400 text-xs uppercase tracking-widest font-bold mb-1">
                  <FaCoins /> Coin Economy
                </div>
                <h2 className="text-2xl font-black text-white mb-6">
                  Awarded vs Redeemed
                </h2>
                {coinFlowData.length ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={coinFlowData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#ffffff0a"
                        />
                        <XAxis
                          dataKey="date"
                          stroke="#94a3b8"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{
                            background: "rgba(15,23,42,0.95)",
                            border: "1px solid rgba(139,92,246,0.3)",
                            borderRadius: "12px",
                            boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                          }}
                          labelStyle={{ color: "#e2e8f0", fontWeight: "bold" }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="awarded"
                          stroke="#a78bfa"
                          strokeWidth={2}
                          name="Awarded"
                        />
                        <Line
                          type="monotone"
                          dataKey="spent"
                          stroke="#f472b6"
                          strokeWidth={2}
                          name="Redeemed"
                        />
                        <Line
                          type="monotone"
                          dataKey="circulation"
                          stroke="#34d399"
                          strokeDasharray="6 4"
                          strokeWidth={2}
                          name="Net"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-72 flex items-center justify-center border border-white/5 rounded-xl">
                    <div className="text-center text-slate-500">
                      <FaCoins className="text-4xl mx-auto mb-3 opacity-30" />
                      <p>No coin flow data yet</p>
                    </div>
                  </div>
                )}
              </GlassCard>
            </div>

            {/* Additional charts */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
              <div className="xl:col-span-2">
                <GlassCard>
                  <div className="flex items-center gap-2 text-purple-400 text-xs uppercase tracking-widest font-bold mb-1">
                    <FaFire /> Game Mix
                  </div>
                  <h2 className="text-2xl font-black text-white mb-6">
                    Plays & Coins by Game
                  </h2>
                  {gameBarData.length ? (
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={gameBarData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#ffffff0a"
                          />
                          <XAxis
                            dataKey="name"
                            stroke="#94a3b8"
                            tick={{ fontSize: 12 }}
                          />
                          <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} />
                          <Tooltip
                            contentStyle={{
                              background: "rgba(15,23,42,0.95)",
                              border: "1px solid rgba(139,92,246,0.3)",
                              borderRadius: "12px",
                              boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                            }}
                            labelStyle={{
                              color: "#e2e8f0",
                              fontWeight: "bold",
                            }}
                          />
                          <Legend />
                          <Bar
                            dataKey="plays"
                            fill="#a78bfa"
                            radius={[10, 10, 0, 0]}
                            name="Plays"
                          />
                          <Bar
                            dataKey="coins"
                            fill="#34d399"
                            radius={[10, 10, 0, 0]}
                            name="Coins"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-72 flex items-center justify-center border border-white/5 rounded-xl">
                      <div className="text-center text-slate-500">
                        <FaFire className="text-4xl mx-auto mb-3 opacity-30" />
                        <p>No game performance data yet</p>
                      </div>
                    </div>
                  )}
                </GlassCard>
              </div>

              <GlassCard>
                <div className="flex items-center gap-2 text-purple-400 text-xs uppercase tracking-widest font-bold mb-1">
                  <FaGift /> Voucher Health
                </div>
                <h2 className="text-2xl font-black text-white mb-6">
                  Status Breakdown
                </h2>
                {voucherChartData.length ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={voucherChartData} layout="vertical">
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#ffffff0a"
                        />
                        <XAxis
                          type="number"
                          stroke="#94a3b8"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis
                          type="category"
                          dataKey="status"
                          stroke="#94a3b8"
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "rgba(15,23,42,0.95)",
                            border: "1px solid rgba(139,92,246,0.3)",
                            borderRadius: "12px",
                            boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                          }}
                          labelStyle={{ color: "#e2e8f0", fontWeight: "bold" }}
                        />
                        <Bar
                          dataKey="count"
                          fill="#fbbf24"
                          radius={[0, 10, 10, 0]}
                          name="Count"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-72 flex items-center justify-center border border-white/5 rounded-xl">
                    <div className="text-center text-slate-500">
                      <FaGift className="text-4xl mx-auto mb-3 opacity-30" />
                      <p>No voucher data yet</p>
                    </div>
                  </div>
                )}
              </GlassCard>
            </div>

            {/* Top Earners */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <GlassCard>
                <div className="flex items-center gap-2 text-purple-400 text-xs uppercase tracking-widest font-bold mb-1">
                  <FaCrown /> Elite Players
                </div>
                <h2 className="text-2xl font-black text-white mb-6">
                  Top Coin Stackers
                </h2>
                <div className="space-y-3">
                  {topEarners.slice(0, 5).map((user: any, idx: any) => (
                    <LeaderboardCard
                      key={user.userName || user._id}
                      user={user}
                      rank={idx + 1}
                    />
                  ))}
                  {!topEarners.length && !loading && (
                    <div className="text-center py-12 text-slate-500 border border-white/5 rounded-xl">
                      <FaCrown className="text-4xl mx-auto mb-3 opacity-30" />
                      <p>No player data yet</p>
                    </div>
                  )}
                </div>
              </GlassCard>
            </div>
          </div>
        </div>
      </Wrapper>
    </AuthGuard>
  );
};

const Page = () => {
  const formType = "Reward Overview";
  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  return <Dashboard data={data} loading={loading} error={error} />;
};

export default Page;
