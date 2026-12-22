import React from "react";
import { MultiPurposeActionPayload, MultiPurposeProps } from "@/hooks/types";

interface MultiPurposeComponentProps extends MultiPurposeProps {
  id: any;
  row?: any;
  field?: string;
  text: string | number | Array<string | number>;
}

const colorMapping: Record<string, string> = {
  Draft: "bg-gray-400",
  Paused: "bg-yellow-500",
  Upcoming: "bg-yellow-500",
  Filled: "bg-blue-500",
  Expired: "bg-red-500",
  Pending_approval: "bg-orange-500",

  Low: "bg-red-400",
  High: "bg-red-600",
  Medium: "bg-red-500",
  Normal: "bg-green-400",
  Assigned: "bg-green-500",
  Critical: "bg-red-700",

  // Member Status
  Joined: "bg-green-500",
  Invited: "bg-blue-400",
  Removed: "bg-red-500",
  Blocked: "bg-red-700",

  // Join Source
  Invite: "bg-blue-500",
  Direct: "bg-green-400",

  // Statuses
  Open: "bg-blue-500",
  Closed: "bg-gray-600",
  On_hold: "bg-yellow-500",
  Resolved: "bg-green-600",
  In_progress: "bg-orange-500",
  "In progress": "bg-orange-500",
  Re_assigned: "bg-purple-500",

  // Boolean
  True: "bg-green-500",
  False: "bg-red-500",

  // Statuses
  New: "bg-blue-500",
  Deactivated: "bg-violet-600",
  Inactive: "bg-red-600",
  Pending: "bg-yellow-500",
  Ongoing: "bg-orange-500",
  Approved: "bg-green-600",
  Completed: "bg-green-500",
  Accepted: "bg-blue-600",
  Requested: "bg-blue-400",
  Rejected: "bg-red-600",
  Cancelled: "bg-red-500",
  Refunded: "bg-purple-500",
  Read: "bg-green-600",
  Unread: "bg-blue-600",
  Deleted: "bg-gray-500",

  // Payment Methods
  Cash: "bg-yellow-600",
  Online: "bg-green-500",
  Offline: "bg-gray-500",

  // Activity
  Active: "bg-green-600",

  // User type or general
  Individual: "bg-blue-400",

  // ApplicationStatus
  Hired: "bg-green-600",
  Applied: "bg-blue-500",
  Offered: "bg-indigo-500",
  Interview: "bg-yellow-500",
  Withdrawn: "bg-gray-500",
  Shortlisted: "bg-purple-500",
  Under_review: "bg-orange-500",
  Offer_declined: "bg-red-500",
  Offer_accepted: "bg-green-500",
  Pending_verification: "bg-yellow-500",

  // CommunityStatus
  Archived: "bg-gray-400",
  Suspended: "bg-red-700",

  // Access Types
  Free: "bg-green-400",
  Paid: "bg-yellow-600",
  Premium: "bg-purple-600",

  // Fallback
  Default: "bg-gray-400",
};

const toDisplayString = (input: any): string => {
  if (Array.isArray(input)) return input.filter(Boolean).join(", ");
  if (input === null || input === undefined) return "";
  return String(input);
};

const capitalize = (str: any) => {
  const value = toDisplayString(str);
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
};

/** Tailwind "bg-<color>-<shade>" -> soft pill colours that read well in light and dark mode. */
const toneFor = (bgClass: string) => {
  const m = bgClass.match(/bg-([a-z]+)-(\d+)/);
  const color = m?.[1] || "gray";
  const tones: Record<string, string> = {
    green: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-emerald-500/30",
    emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-emerald-500/30",
    red: "bg-rose-500/15 text-rose-600 dark:text-rose-300 ring-rose-500/30",
    yellow: "bg-amber-500/15 text-amber-600 dark:text-amber-300 ring-amber-500/30",
    orange: "bg-orange-500/15 text-orange-600 dark:text-orange-300 ring-orange-500/30",
    blue: "bg-sky-500/15 text-sky-600 dark:text-sky-300 ring-sky-500/30",
    indigo: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 ring-indigo-500/30",
    purple: "bg-violet-500/15 text-violet-600 dark:text-violet-300 ring-violet-500/30",
    violet: "bg-violet-500/15 text-violet-600 dark:text-violet-300 ring-violet-500/30",
    gray: "bg-slate-500/15 text-slate-600 dark:text-slate-300 ring-slate-500/30",
  };
  return tones[color] || tones.gray;
};

const ROLE_TONES: Record<string, string> = {
  General_user: "bg-slate-500",
  Influencer: "bg-violet-500",
  Brand: "bg-blue-500",
  Videographer: "bg-orange-500",
  Educator: "bg-emerald-500",
  Verified: "bg-green-500",
  Not_verified: "bg-red-500",
};

const MultiPurposeComponent: React.FC<MultiPurposeComponentProps> = ({
  id,
  row,
  field,
  type,
  text,
  onClick,
  options = [],
  optionLabels,
  confirmNote,
  onSelectChange,
  isMultiple = false,
  placeholder = "--Select--",
  selectedValues,
}) => {
  const displayText = toDisplayString(text);
  const colorKey = capitalize(displayText).split(" ").join("_") || "Default";
  const tone = toneFor(ROLE_TONES[colorKey] || colorMapping[colorKey] || colorMapping["Default"]);
  const commonStyles = `inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${tone}`;
  const normalizedSelectedValues = isMultiple
    ? selectedValues ??
      (Array.isArray(text)
        ? text.map((value) => String(value))
        : displayText
        ? [displayText]
        : [])
    : undefined;
  const singleSelectValue = !isMultiple
    ? options.includes(displayText)
      ? displayText
      : ""
    : undefined;

  switch (type) {
    case "label":
      return (
        <span className={commonStyles}>
          <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
          {displayText === "true" ? "Yes" : displayText === "false" ? "No" : displayText.split("_").join(" ")}
        </span>
      );

    case "button":
      return (
        <button
          type="button"
          title="Tap to click"
          className={`${commonStyles} w-full cursor-pointer hover:opacity-80`}
          onClick={() =>
            onClick &&
            onClick({
              id,
              row,
              text: displayText,
              _id: id,
              value: displayText,
              status: displayText,
              field,
            } satisfies MultiPurposeActionPayload)
          }
        >
          {displayText}
        </button>
      );

    case "select":
      return (
        <div className="relative w-full">
          <select
            multiple={isMultiple}
            value={
              isMultiple ? normalizedSelectedValues : singleSelectValue ?? ""
            }
            className={`${
              isMultiple
                ? "w-full rounded-lg border border-primary bg-white px-3 py-2 text-sm text-iconBlack outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                : `pill-select ${commonStyles} min-w-full cursor-pointer appearance-none !rounded-lg pr-7 outline-none`
            }`}
            onChange={(event) => {
              if (!onSelectChange) return;
              if (isMultiple) {
                const selected = Array.from(event.target.selectedOptions).map(
                  (option) => option.value
                );
                onSelectChange({
                  id,
                  _id: id,
                  row,
                  text: selected.join(", "),
                  value: selected,
                  status: selected,
                  field,
                } satisfies MultiPurposeActionPayload);
              } else {
                onSelectChange({
                  id,
                  _id: id,
                  row,
                  text: event.target.value,
                  value: event.target.value,
                  status: event.target.value,
                  field,
                  optionLabels,
                  confirmNote,
                } satisfies MultiPurposeActionPayload);
              }
            }}
          >
            {!isMultiple && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((option, index) => (
              <option
                key={index}
                value={option}
                disabled={!isMultiple && option === singleSelectValue}
              >
                {optionLabels?.[option] ?? option.split("_").join(" ")}
              </option>
            ))}
          </select>
          {!isMultiple && (
            <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[9px] opacity-70">
              ▼
            </span>
          )}
          {isMultiple && (
            <p className="mt-1 text-[10px] uppercase tracking-wide text-gray-400">
              Hold Ctrl/Cmd to select multiple
            </p>
          )}
        </div>
      );

    default:
      return null;
  }
};

export default MultiPurposeComponent;
