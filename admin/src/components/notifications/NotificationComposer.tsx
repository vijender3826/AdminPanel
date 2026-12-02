"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  FiBell,
  FiImage,
  FiLink,
  FiSearch,
  FiSend,
  FiTrash2,
  FiUser,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { Fetch, Post } from "@/hooks/apiUtils";

type Audience = "all" | "role" | "users";
type PickedUser = { _id: string; name: string; sub?: string; avatar?: string };

const ROLES = [
  { value: "general_user", label: "Users" },
  { value: "influencer", label: "Influencers" },
  { value: "brand", label: "Brands" },
  { value: "videographer", label: "Videographers" },
];

const SEARCH_FIELDS = [
  { value: "firstName", label: "Name" },
  { value: "mobile", label: "Mobile" },
  { value: "email", label: "Email" },
  { value: "username", label: "Username" },
];

const userName = (u: any) =>
  [u?.firstName, u?.lastName].filter(Boolean).join(" ") || u?.username || u?.mobile || "User";

/** Admin composer: custom push + in-app notification (optional image) to all / a role / chosen users. */
const NotificationComposer = ({ onSent }: { onSent?: () => void }) => {
  const [audience, setAudience] = useState<Audience>("all");
  const [role, setRole] = useState("influencer");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imageMode, setImageMode] = useState<"upload" | "url">("upload");
  const [picked, setPicked] = useState<PickedUser[]>([]);
  const [searchField, setSearchField] = useState("firstName");
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<PickedUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const previewSrc = useMemo(
    () => (imageFile ? URL.createObjectURL(imageFile) : imageUrl.trim() || ""),
    [imageFile, imageUrl],
  );
  useEffect(() => () => {
    if (imageFile && previewSrc.startsWith("blob:")) URL.revokeObjectURL(previewSrc);
  }, [imageFile, previewSrc]);

  // Debounced user search for "Selected users".
  useEffect(() => {
    if (audience !== "users") return;
    const term = search.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res: any = await Fetch(
          "api/user/admin",
          { page: 1, limit: 8, search: term, searchkey: searchField },
          10000,
          true,
          false,
        );
        const rows = res?.data?.result || [];
        setResults(
          rows.map((u: any) => ({
            _id: u._id,
            name: userName(u),
            sub: [u.role?.replace("_", " "), u.mobile || u.email].filter(Boolean).join(" · "),
            avatar: u.avatar,
          })),
        );
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [search, searchField, audience]);

  const addUser = (u: PickedUser) =>
    setPicked((prev) => (prev.some((p) => p._id === u._id) ? prev : [...prev, u]));

  const reset = () => {
    setTitle("");
    setMessage("");
    setImageFile(null);
    setImageUrl("");
    setPicked([]);
    setSearch("");
  };

  const canSend =
    title.trim().length > 0 &&
    message.trim().length > 0 &&
    (audience !== "users" || picked.length > 0) &&
    !sending;

  const audienceLabel =
    audience === "all"
      ? "all users"
      : audience === "role"
        ? ROLES.find((r) => r.value === role)?.label.toLowerCase()
        : `${picked.length} selected user${picked.length === 1 ? "" : "s"}`;

  const send = async () => {
    if (!canSend) return;
    if (!window.confirm(`Send this notification to ${audienceLabel}?`)) return;
    const fd = new FormData();
    fd.append("title", title.trim());
    fd.append("message", message.trim());
    fd.append("audience", audience);
    if (audience === "role") fd.append("role", role);
    if (audience === "users") fd.append("userIds", JSON.stringify(picked.map((p) => p._id)));
    if (imageMode === "upload" && imageFile) fd.append("image", imageFile);
    if (imageMode === "url" && imageUrl.trim()) fd.append("imageUrl", imageUrl.trim());
    setSending(true);
    try {
      const res: any = await Post("api/notifications/admin/send", fd, 60000);
      if (res?.success) {
        reset();
        onSent?.();
      }
    } catch (e: any) {
      toast.error(e?.message || "Could not send notification");
    } finally {
      setSending(false);
    }
  };

  const tabBtn = (active: boolean) =>
    `flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
      active ? "bg-surface text-accent shadow-card" : "text-muted hover:text-content"
    }`;

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <div className="card space-y-5 p-5">
        {/* Audience */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-soft">Send to</p>
          <div className="flex gap-1 rounded-2xl bg-surface-3 p-1">
            <button type="button" className={tabBtn(audience === "all")} onClick={() => setAudience("all")}>
              <FiUsers /> All users
            </button>
            <button type="button" className={tabBtn(audience === "role")} onClick={() => setAudience("role")}>
              <FiUser /> By role
            </button>
            <button type="button" className={tabBtn(audience === "users")} onClick={() => setAudience("users")}>
              <FiSearch /> Selected users
            </button>
          </div>
        </div>

        {audience === "role" && (
          <div className="flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                  role === r.value
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-line text-muted hover:border-accent hover:text-content"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}

        {audience === "users" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <select
                value={searchField}
                onChange={(e) => setSearchField(e.target.value)}
                className="rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-content outline-none"
              >
                {SEARCH_FIELDS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
              <div className="relative flex-1">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Type at least 2 characters…"
                  className="input !pl-9"
                />
              </div>
            </div>
            {(results.length > 0 || searching) && (
              <div className="max-h-56 divide-y divide-[var(--border)] overflow-auto rounded-xl border border-line">
                {searching && <p className="px-3 py-2 text-xs text-soft">Searching…</p>}
                {results.map((u) => {
                  const added = picked.some((p) => p._id === u._id);
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => addUser(u)}
                      disabled={added}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-2 disabled:opacity-50"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-xs font-bold uppercase text-white">
                        {u.name.charAt(0)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-content">{u.name}</span>
                        <span className="block truncate text-xs capitalize text-soft">{u.sub}</span>
                      </span>
                      <span className="text-xs font-bold text-accent">{added ? "Added" : "+ Add"}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {picked.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {picked.map((p) => (
                  <span
                    key={p._id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft py-1 pl-3 pr-1.5 text-xs font-semibold text-accent"
                  >
                    {p.name}
                    <button
                      type="button"
                      onClick={() => setPicked((prev) => prev.filter((x) => x._id !== p._id))}
                      className="rounded-full p-0.5 hover:bg-accent hover:text-white"
                      aria-label={`Remove ${p.name}`}
                    >
                      <FiX size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Content */}
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 flex justify-between text-xs font-bold uppercase tracking-wider text-soft">
              Title <span className="font-medium normal-case">{title.length}/80</span>
            </span>
            <input
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New brand campaigns are live 🎉"
              className="input"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 flex justify-between text-xs font-bold uppercase tracking-wider text-soft">
              Message <span className="font-medium normal-case">{message.length}/300</span>
            </span>
            <textarea
              value={message}
              maxLength={300}
              rows={4}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the notification text…"
              className="input resize-none"
            />
          </label>
        </div>

        {/* Image */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-soft">Image (optional)</span>
            <div className="flex gap-1 rounded-xl bg-surface-3 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setImageMode("upload")}
                className={`rounded-lg px-2.5 py-1 font-semibold ${imageMode === "upload" ? "bg-surface text-accent" : "text-muted"}`}
              >
                Upload
              </button>
              <button
                type="button"
                onClick={() => setImageMode("url")}
                className={`rounded-lg px-2.5 py-1 font-semibold ${imageMode === "url" ? "bg-surface text-accent" : "text-muted"}`}
              >
                URL
              </button>
            </div>
          </div>
          {imageMode === "upload" ? (
            <div
              onClick={() => fileRef.current?.click()}
              className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-line bg-surface-2 px-4 py-4 transition hover:border-accent"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <FiImage size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-content">
                  {imageFile ? imageFile.name : "Choose an image"}
                </p>
                <p className="text-xs text-soft">JPG / PNG / WebP, landscape 2:1 looks best in push.</p>
              </div>
              {imageFile && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setImageFile(null);
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="rounded-lg p-2 text-muted hover:text-rose-500"
                  aria-label="Remove image"
                >
                  <FiTrash2 />
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </div>
          ) : (
            <div className="relative">
              <FiLink className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://…/banner.jpg"
                className="input !pl-9"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-muted">
            Goes to <b className="text-content">{audienceLabel}</b> as a push notification and in their in-app inbox.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={reset} className="btn-ghost">
              Clear
            </button>
            <button type="button" onClick={send} disabled={!canSend} className="btn-primary">
              <FiSend /> {sending ? "Sending…" : "Send notification"}
            </button>
          </div>
        </div>
      </div>

      {/* Live preview */}
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-soft">Preview</p>
        <div className="rounded-[2rem] border border-line bg-gradient-to-b from-slate-800 to-slate-950 p-4 shadow-pop">
          <div className="mb-3 flex justify-between px-2 text-[11px] font-semibold text-white/70">
            <span>9:41</span>
            <span>●●● ᯤ ▮</span>
          </div>
          <div className="rounded-2xl bg-white/10 p-3 text-white backdrop-blur">
            <div className="flex items-center gap-2 text-[11px] text-white/70">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.png" alt="" className="h-4 w-4 rounded" />
              <span className="font-semibold">Collab Skool</span>
              <span>· now</span>
            </div>
            <p className="mt-1.5 text-sm font-bold">{title || "Notification title"}</p>
            <p className="mt-0.5 line-clamp-3 text-xs text-white/80">
              {message || "Your message will appear here."}
            </p>
            {previewSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewSrc}
                alt=""
                className="mt-2 aspect-[2/1] w-full rounded-xl object-cover"
                onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
              />
            )}
          </div>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-white/50">
            <FiBell /> Android shows the image when the notification is expanded
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotificationComposer;
