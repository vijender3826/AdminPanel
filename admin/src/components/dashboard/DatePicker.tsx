// app/components/dashboard/DateRangePicker.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  format,
  subDays,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
} from "date-fns";

type QuickRange = "today" | "week" | "month" | "year";
type RangeOption = QuickRange | "custom";

interface DateRangePickerProps {
  onDateChange: (start: string, end: string) => void;
  initialRange?: QuickRange;
}

export function DateRangePicker({
  onDateChange,
  initialRange = "week",
}: DateRangePickerProps) {
  const [selectedRange, setSelectedRange] =
    useState<RangeOption>(initialRange);
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const handleQuickSelect = useCallback(
    (range: QuickRange) => {
      const today = new Date();
      let start: string;
      let end: string;

      switch (range) {
        case "today":
          start = format(today, "yyyy-MM-dd");
          end = format(today, "yyyy-MM-dd");
          break;
        case "week":
          start = format(subDays(today, 7), "yyyy-MM-dd");
          end = format(today, "yyyy-MM-dd");
          break;
        case "month":
          start = format(startOfMonth(today), "yyyy-MM-dd");
          end = format(endOfMonth(today), "yyyy-MM-dd");
          break;
        case "year":
          start = format(startOfYear(today), "yyyy-MM-dd");
          end = format(endOfYear(today), "yyyy-MM-dd");
          break;
        default:
          return;
      }

      setSelectedRange(range);
      setCustomStartDate(start);
      setCustomEndDate(end);
      onDateChange(start, end);
    },
    [onDateChange]
  );

  useEffect(() => {
    handleQuickSelect(initialRange);
  }, [handleQuickSelect, initialRange]);

  const handleCustomDateApply = () => {
    if (customStartDate && customEndDate) {
      setSelectedRange("custom");
      onDateChange(customStartDate, customEndDate);
    }
  };

  const rangeConfig = {
    today: { label: "Today", icon: "📅" },
    week: { label: "7D", icon: "📊" },
    month: { label: "1M", icon: "📈" },
    year: { label: "1Y", icon: "🎯" },
  };

  return (
    <div className="bg-slate-800/30 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Time Range</h3>
            <p className="text-slate-400 text-sm">Select analysis period</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          {/* Quick Select Buttons */}
          <div className="flex gap-2 p-1 bg-slate-800/50 rounded-xl border border-slate-700/50">
            {(["today", "week", "month", "year"] as const).map((range) => (
              <button
                key={range}
                onClick={() => handleQuickSelect(range)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  selectedRange === range
                    ? "bg-blue-600 text-white shadow-lg"
                    : "text-slate-400 hover:text-white hover:bg-slate-700/50"
                }`}
              >
                <span className="text-xs">{rangeConfig[range].icon}</span>
                {rangeConfig[range].label}
              </button>
            ))}
          </div>

          {/* Custom Date Picker */}
          <div className="flex items-center gap-3 p-2 bg-slate-800/50 rounded-xl border border-slate-700/50">
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-3 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-white placeholder-slate-400"
              />
              <span className="text-slate-400">→</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-3 py-2 bg-slate-700/50 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-white placeholder-slate-400"
              />
            </div>
            <button
              onClick={handleCustomDateApply}
              disabled={!customStartDate || !customEndDate}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all text-sm font-medium shadow-sm"
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
