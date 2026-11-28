import { TrendingUp, TrendingDown } from "lucide-react";

interface StatCardProps {
  title: string;
  color: string;
  prefix?: string;
  suffix?: string;
  trend?: "up" | "down";
  value: number | string;
  icon: React.ElementType;
  trendValue?: number | string;
}

// Reusable StatCard
export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  trend,
  color,
  trendValue,
  icon: Icon,
  prefix = "",
  suffix = "",
}) => (
  <div className="bg-whiteBg rounded-xl p-4 transition-all duration-300">
    <div className="flex items-start justify-between mb-4">
      <div className={`p-3 rounded-lg bg-gradient-to-br ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      {trend && (
        <div
          className={`flex items-center gap-1 px-2 py-1 rounded-full text-sm font-semibold ${
            trend === "up"
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {trend === "up" ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          {trendValue}%
        </div>
      )}
    </div>
    <p className="text-iconBlack text-sm font-medium mb-1">{title}</p>
    <p className="text-3xl font-bold text-iconBlack">
      {prefix}
      {typeof value === "number" ? value.toLocaleString() : value}
      {suffix}
    </p>
  </div>
);
