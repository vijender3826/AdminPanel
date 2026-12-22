"use client";

import { useState } from "react";
import { FiAlertTriangle, FiBell, FiCheck } from "react-icons/fi";

const pretty = (v: any) =>
  String(Array.isArray(v) ? v.filter(Boolean).pop() ?? "" : v ?? "")
    .replace(/_/g, " ")
    .trim();

/** Confirmation for inline table changes (status / role selects, action buttons). */
const ConfirmModal = ({
  data,
  onClose,
  handleAction,
}: {
  data: any;
  onClose: () => void;
  handleAction: (data: any) => void | Promise<void>;
}) => {
  const [busy, setBusy] = useState(false);
  const field = data?.field as string | undefined;
  const label = (v: any) => data?.optionLabels?.[String(v)] ?? pretty(v);
  const next = label(data?.value ?? data?.status);
  const current = field ? label(data?.row?.[field]) : "";
  const who =
    [data?.row?.firstName, data?.row?.lastName].filter(Boolean).join(" ") ||
    data?.row?.username ||
    data?.row?.name ||
    "";
  const note =
    data?.confirmNote ??
    (field === "role" || field === "status"
      ? "The user gets a push notification and the app updates right away."
      : "");

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4 px-2 pt-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
        <FiAlertTriangle size={26} />
      </span>
      <div>
        <h2 className="text-xl font-extrabold text-content">
          {field && next ? `Change ${field === "role" ? "role" : field.replace(/([A-Z])/g, " $1").toLowerCase()}?` : "Are you sure?"}
        </h2>
        {field && next ? (
          <p className="mt-2 text-sm text-muted">
            {who && <b className="text-content">{who}</b>} {who && "· "}
            <span className="capitalize">{current || "—"}</span> →{" "}
            <span className="font-bold capitalize text-accent">{next}</span>
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted">Please confirm you want to proceed.</p>
        )}
      </div>
      {note && (
        <p className="flex items-center gap-2 rounded-xl bg-accent-soft px-3 py-2 text-xs font-medium text-accent">
          <FiBell className="shrink-0" /> {note}
        </p>
      )}
      <div className="mt-2 flex w-full justify-center gap-3">
        <button type="button" onClick={onClose} className="btn-ghost min-w-28">
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await handleAction(data);
            } finally {
              setBusy(false);
            }
          }}
          className="btn-primary min-w-28"
        >
          <FiCheck /> {busy ? "Saving…" : "Confirm"}
        </button>
      </div>
    </div>
  );
};

export default ConfirmModal;
