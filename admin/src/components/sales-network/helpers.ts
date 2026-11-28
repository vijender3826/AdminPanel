"use client";

export const formatStatus = (value?: string) => {
  if (!value) return "Unknown";
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const getStatusBadge = (value?: string) => {
  const normalized = value?.toLowerCase() ?? "";
  const base = "px-2 py-1 rounded-full text-xs font-semibold";
  switch (normalized) {
    case "active":
      return `${base} bg-emerald-100 text-emerald-700`;
    case "inactive":
    case "suspended":
      return `${base} bg-rose-100 text-rose-700`;
    case "pending":
      return `${base} bg-amber-100 text-amber-700`;
    case "completed":
    case "delivered":
      return `${base} bg-sky-100 text-sky-700`;
    case "in_progress":
    case "in progress":
    case "checked_in":
      return `${base} bg-indigo-100 text-indigo-700`;
    default:
      return `${base} bg-gray-100 text-gray-600`;
  }
};

export const formatMinutes = (minutes?: number) => {
  if (!minutes) return "0 min";
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
};
