"use client";

import dayjs from "dayjs";
import React, { useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  FiCheck,
  FiChevronDown,
  FiCode,
  FiCopy,
  FiExternalLink,
  FiMail,
  FiPhone,
  FiSearch,
  FiX,
} from "react-icons/fi";

/**
 * Record detail view ("eye" action in every table).
 * Shows a profile-style header, then the record's fields as readable label/value cards:
 * dates formatted, booleans as Yes/No, images/videos previewed, links clickable, nested
 * objects as their own sections and arrays as chips or item cards. Raw JSON stays one click away.
 */

interface DataPreviewProps {
  title?: string;
  data: Record<string, any>;
  // Kept for compatibility with older callers.
  maxDepth?: number;
  enableCopy?: boolean;
  enableSearch?: boolean;
  enableFilter?: boolean;
  theme?: "light" | "dark" | "glassmorphism";
}

const HIDDEN_KEYS = new Set([
  "__v",
  "password",
  "refreshToken",
  "fcmToken",
  "deviceTokens",
  "accessToken",
  "instagramVerifyKey",
  "otp",
]);

const IMAGE_KEYS = ["avatar", "image", "profilePicture", "logo", "profilePic", "heroImage", "thumbnail"];
const TITLE_KEYS = ["name", "fullName", "companyName", "title", "username"];
const SUBTITLE_KEYS = ["email", "mobile", "phone", "slug"];
const BADGE_KEYS = ["status", "role", "verificationStatus", "accountStatus", "type", "isActive"];

const humanize = (key: string) =>
  key
    .replace(/[_\-.]/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bId\b/g, "ID")
    .replace(/\bUrl\b/g, "URL");

const isObjectId = (v: any) => typeof v === "string" && /^[a-f0-9]{24}$/i.test(v);
const isUrl = (v: any) => typeof v === "string" && /^https?:\/\//i.test(v);
const isImageUrl = (v: any) =>
  isUrl(v) && (/\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(v) || /firebasestorage|googleusercontent|cdninstagram|fbcdn/i.test(v));
const isVideoUrl = (v: any) => isUrl(v) && /\.(mp4|mov|webm|m4v)(\?|$)/i.test(v);
const isEmail = (v: any) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isIsoDate = (v: any) =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) && dayjs(v).isValid();
const isPlainObject = (v: any) => v && typeof v === "object" && !Array.isArray(v);
const isEmpty = (v: any) =>
  v === null ||
  v === undefined ||
  v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (isPlainObject(v) && Object.keys(v).length === 0);

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    /* ignore */
  }
};

const pillTone = (value: string) => {
  const v = value.toLowerCase();
  if (["active", "approved", "verified", "completed", "accepted", "paid", "true", "success", "read"].includes(v))
    return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-emerald-500/30";
  if (["pending", "pending_verification", "in_progress", "processing", "unread", "draft"].includes(v))
    return "bg-amber-500/15 text-amber-600 dark:text-amber-300 ring-amber-500/30";
  if (["inactive", "suspended", "rejected", "cancelled", "failed", "false", "not-verified", "deleted", "expired"].includes(v))
    return "bg-rose-500/15 text-rose-600 dark:text-rose-300 ring-rose-500/30";
  return "bg-sky-500/15 text-sky-600 dark:text-sky-300 ring-sky-500/30";
};

const Pill = ({ children, tone }: { children: React.ReactNode; tone?: string }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${
      tone || pillTone(String(children))
    }`}
  >
    {children}
  </span>
);

/** One primitive value, rendered by what it looks like. */
const Value = ({ value }: { value: any }) => {
  if (value === null || value === undefined || value === "") return <span className="text-soft">—</span>;
  if (typeof value === "boolean")
    return (
      <Pill tone={value ? undefined : "bg-slate-500/15 text-slate-500 dark:text-slate-300 ring-slate-500/30"}>
        {value ? <FiCheck /> : <FiX />} {value ? "Yes" : "No"}
      </Pill>
    );
  if (typeof value === "number") return <span className="font-semibold tabular-nums">{value.toLocaleString("en-IN")}</span>;
  if (isIsoDate(value))
    return (
      <span>
        {dayjs(value).format("DD MMM YYYY")}
        <span className="ml-1.5 text-xs text-soft">{dayjs(value).format("h:mm A")}</span>
      </span>
    );
  if (isImageUrl(value))
    return (
      <a href={value} target="_blank" rel="noreferrer" className="inline-block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt="" className="h-24 w-24 rounded-xl border border-line object-cover hover:opacity-90" />
      </a>
    );
  if (isVideoUrl(value))
    return <video src={value} controls className="max-h-48 w-full max-w-sm rounded-xl border border-line bg-black" />;
  if (isUrl(value))
    return (
      <a href={value} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 break-all text-accent hover:underline">
        {value.length > 60 ? `${value.slice(0, 60)}…` : value} <FiExternalLink className="shrink-0" />
      </a>
    );
  if (isEmail(value))
    return (
      <a href={`mailto:${value}`} className="inline-flex items-center gap-1 text-accent hover:underline">
        <FiMail /> {value}
      </a>
    );
  if (isObjectId(value))
    return (
      <button type="button" onClick={() => copy(value)} className="group inline-flex items-center gap-1 font-mono text-xs text-muted hover:text-accent">
        {value} <FiCopy className="opacity-0 group-hover:opacity-100" />
      </button>
    );
  const text = String(value);
  if (/<[a-z][\s\S]*>/i.test(text)) {
    return <span className="whitespace-pre-line">{text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}</span>;
  }
  return <span className="whitespace-pre-line break-words">{text}</span>;
};

const Field = ({ label, value }: { label: string; value: any }) => (
  <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-soft">{label}</p>
    <div className="mt-1 text-sm text-content">
      <Value value={value} />
    </div>
  </div>
);

const ArrayView = ({ items, depth }: { items: any[]; depth: number }) => {
  if (items.every((i) => !isPlainObject(i) && !Array.isArray(i))) {
    if (items.every(isImageUrl)) {
      return (
        <div className="flex flex-wrap gap-2">
          {items.map((src, i) => (
            <Value key={i} value={src} />
          ))}
        </div>
      );
    }
    return (
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, i) =>
          isObjectId(item) ? (
            <Value key={i} value={item} />
          ) : (
            <span key={i} className="rounded-lg bg-surface-3 px-2 py-1 text-xs font-medium text-content">
              {String(item)}
            </span>
          ),
        )}
      </div>
    );
  }
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {items.map((item, i) => (
        <div key={i} className="rounded-xl border border-line bg-surface p-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-soft">#{i + 1}</p>
          {isPlainObject(item) ? <ObjectView obj={item} depth={depth + 1} compact /> : <Value value={item} />}
        </div>
      ))}
    </div>
  );
};

/** Primitive fields as a grid, then nested objects / arrays as collapsible sections. */
const ObjectView = ({
  obj,
  depth = 0,
  compact = false,
  filter = "",
}: {
  obj: Record<string, any>;
  depth?: number;
  compact?: boolean;
  filter?: string;
}) => {
  const entries = Object.entries(obj).filter(
    ([k, v]) => !HIDDEN_KEYS.has(k) && !isEmpty(v) && (!filter || k.toLowerCase().includes(filter) || String(v).toLowerCase().includes(filter)),
  );
  const primitives = entries.filter(([, v]) => !isPlainObject(v) && !Array.isArray(v));
  const nested = entries.filter(([, v]) => isPlainObject(v) || Array.isArray(v));

  return (
    <div className="space-y-4">
      {primitives.length > 0 && (
        <div className={`grid gap-2.5 ${compact ? "grid-cols-1 sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
          {primitives.map(([k, v]) => (
            <Field key={k} label={humanize(k)} value={v} />
          ))}
        </div>
      )}
      {nested.map(([k, v]) => (
        <Section key={k} title={humanize(k)} count={Array.isArray(v) ? v.length : undefined} defaultOpen={depth < 1}>
          {Array.isArray(v) ? <ArrayView items={v} depth={depth} /> : <ObjectView obj={v} depth={depth + 1} compact />}
        </Section>
      ))}
    </div>
  );
};

const Section = ({
  title,
  count,
  children,
  defaultOpen = true,
}: {
  title: string;
  count?: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-line">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-4 py-3 text-left"
      >
        <span className="heading text-sm font-bold">{title}</span>
        {typeof count === "number" && (
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent">{count}</span>
        )}
        <FiChevronDown className={`ml-auto text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="border-t border-line p-4">{children}</div>}
    </div>
  );
};

const pick = (obj: any, keys: string[]) => {
  for (const k of keys) {
    const v = obj?.[k];
    if (typeof v === "string" && v.trim()) return v;
    if (Array.isArray(v) && typeof v[0]?.url === "string") return v[0].url;
  }
  return undefined;
};

const DataPreview: React.FC<DataPreviewProps> = ({ data, title }) => {
  const [query, setQuery] = useState("");
  const [showRaw, setShowRaw] = useState(false);
  const record = useMemo(() => (isPlainObject(data) ? data : {}), [data]);

  // Populated relations (e.g. userId: {...}) are shown as their own section.
  const user = isPlainObject(record.userId) ? record.userId : undefined;
  const fullName = [record.firstName || user?.firstName, record.lastName || user?.lastName].filter(Boolean).join(" ");
  const heading = title || fullName || pick(record, TITLE_KEYS) || pick(user, TITLE_KEYS) || "Record details";
  const subtitle = pick(record, SUBTITLE_KEYS) || pick(user, SUBTITLE_KEYS);
  const image = pick(record, IMAGE_KEYS) || pick(user, IMAGE_KEYS);
  const badges = BADGE_KEYS.map((k) => [k, record[k]] as const).filter(
    ([, v]) => typeof v === "string" || typeof v === "boolean",
  );

  if (!Object.keys(record).length) {
    return <p className="p-8 text-center text-sm text-muted">No details available for this record.</p>;
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4 border-b border-line bg-surface-2 px-5 py-5 pr-14">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-16 w-16 rounded-2xl border border-line object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand text-2xl font-black uppercase text-white">
            {String(heading).charAt(0)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-xl font-extrabold text-content">{heading}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {subtitle && (
              <span className="inline-flex items-center gap-1">
                {isEmail(subtitle) ? <FiMail /> : <FiPhone />} {subtitle}
              </span>
            )}
            {record._id && (
              <button
                type="button"
                onClick={() => copy(String(record._id))}
                className="inline-flex items-center gap-1 font-mono text-xs text-soft hover:text-accent"
                title="Copy ID"
              >
                #{String(record._id).slice(-8).toUpperCase()} <FiCopy />
              </button>
            )}
          </div>
          {badges.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {badges.map(([k, v]) => (
                <Pill key={k}>
                  <span className="opacity-60">{humanize(k)}:</span> {String(v).replace(/_/g, " ")}
                </Pill>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <div className="relative w-full max-w-xs">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a field…"
            className="input !py-1.5 !pl-9"
          />
        </div>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => copy(JSON.stringify(record, null, 2))} className="btn-ghost !py-1.5">
            <FiCopy /> Copy JSON
          </button>
          <button type="button" onClick={() => setShowRaw((r) => !r)} className="btn-ghost !py-1.5">
            <FiCode /> {showRaw ? "Formatted" : "Raw"}
          </button>
        </div>
      </div>

      <div className="p-5">
        {showRaw ? (
          <pre className="max-h-[60vh] overflow-auto rounded-xl border border-line bg-surface-2 p-4 text-xs text-content">
            {JSON.stringify(record, null, 2)}
          </pre>
        ) : (
          <ObjectView obj={record} filter={query.trim().toLowerCase()} />
        )}
      </div>
    </div>
  );
};

export default DataPreview;
