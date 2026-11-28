import React from "react";
import { MultiPurposeActionPayload, MultiPurposeProps } from "@/hooks/types";

interface MultiPurposeComponentProps extends MultiPurposeProps {
  id: any;
  row?: any;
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

const MultiPurposeComponent: React.FC<MultiPurposeComponentProps> = ({
  id,
  row,
  type,
  text,
  onClick,
  options = [],
  onSelectChange,
  isMultiple = false,
  placeholder = "--Select--",
  selectedValues,
}) => {
  const commonStyles = `px-3 py-1.5 rounded-lg text-white capitalize flex items-center justify-center text-sm font-bold`;
  const displayText = toDisplayString(text);
  const colorKey = capitalize(displayText).split(" ").join("_") || "Default";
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
        <span
          className={`${commonStyles} ${
            colorMapping[colorKey] || colorMapping["Default"]
          }`}
        >
          {displayText.split("_").join(" ")}
        </span>
      );

    case "button":
      return (
        <button
          type="button"
          title="Tap to click"
          className={`${commonStyles} bg-blue-500 w-full text-white cursor-pointer hover:opacity-90`}
          onClick={() =>
            onClick &&
            onClick({
              id,
              row,
              text: displayText,
              _id: id,
              value: displayText,
              status: displayText,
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
                : `${commonStyles} min-w-full appearance-none outline-none relative pr-8 ${
                    colorMapping[colorKey] || colorMapping["Default"]
                  } text-black`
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
                } satisfies MultiPurposeActionPayload);
              } else {
                onSelectChange({
                  id,
                  _id: id,
                  row,
                  text: event.target.value,
                  value: event.target.value,
                  status: event.target.value,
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
                {option.split("_").join(" ")}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-white">
            ▼
          </span>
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
