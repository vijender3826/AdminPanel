import React from "react";
import { FiCalendar } from "react-icons/fi";

interface DateFilterProps {
  endDate: string;
  startDate: string;
  setEndDate: (value: string) => void;
  setStartDate: (value: string) => void;
  fetchFilteredData: (params: { start?: string; end?: string }) => void;
}

const DateFilter: React.FC<DateFilterProps> = ({
  endDate,
  startDate,
  setEndDate,
  setStartDate,
  fetchFilteredData,
}) => {
  const field =
    "rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-content outline-none focus:border-accent";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-soft">
        <FiCalendar /> Date
      </span>
      <input
        type="date"
        value={startDate}
        max={endDate}
        aria-label="Start date"
        onChange={(e) => {
          setStartDate(e.target.value);
          if (endDate) fetchFilteredData({ start: e.target.value });
        }}
        className={field}
      />
      <span className="text-soft">→</span>
      <input
        type="date"
        value={endDate}
        min={startDate}
        aria-label="End date"
        onChange={(e) => {
          setEndDate(e.target.value);
          if (startDate) fetchFilteredData({ end: e.target.value });
        }}
        className={field}
      />
    </div>
  );
};

export default DateFilter;
