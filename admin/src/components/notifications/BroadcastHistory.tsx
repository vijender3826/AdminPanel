"use client";

import dayjs from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { FiEye, FiInbox, FiRefreshCw, FiUsers } from "react-icons/fi";
import { Fetch } from "@/hooks/apiUtils";

interface Broadcast {
  _id: string;
  title: string;
  message: string;
  image?: string;
  createdAt: string;
  recipients: number;
  read: number;
  roles: string[];
}

/** Custom notifications sent from the admin panel, newest first. */
const BroadcastHistory = ({ refreshKey = 0 }: { refreshKey?: number }) => {
  const [rows, setRows] = useState<Broadcast[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const res: any = await Fetch("api/notifications/admin/broadcasts", { page: p, limit: 10 }, 10000, true, false);
      setRows(res?.data?.result || []);
      setTotalPages(res?.data?.pagination?.totalPages || 1);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load, refreshKey]);

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="heading text-base font-extrabold">Sent notifications</h3>
          <p className="text-sm text-muted">Custom notifications sent from this panel.</p>
        </div>
        <button type="button" onClick={() => load(page)} className="btn-ghost">
          <FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {!loading && rows.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <FiInbox size={22} />
          </span>
          <p className="font-bold text-content">Nothing sent yet</p>
          <p className="text-sm text-muted">Notifications you send will be listed here.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((b) => {
            const readPct = b.recipients ? Math.round((b.read / b.recipients) * 100) : 0;
            return (
              <li key={b._id} className="flex gap-4 rounded-2xl border border-line bg-surface-2 p-3">
                {b.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.image} alt="" className="h-20 w-32 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-brand text-2xl font-black text-white">
                    {b.title?.charAt(0) || "N"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-bold text-content">{b.title}</p>
                    <span className="text-xs text-soft">{dayjs(b.createdAt).format("DD MMM YYYY, h:mm A")}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted">{b.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-content">
                      <FiUsers /> {b.recipients} recipients
                    </span>
                    <span className="inline-flex items-center gap-1 text-muted">
                      <FiEye /> {b.read} read ({readPct}%)
                    </span>
                    <span className="flex gap-1">
                      {b.roles?.map((r) => (
                        <span key={r} className="rounded-full bg-surface-3 px-2 py-0.5 capitalize text-muted">
                          {r.replace("_", " ")}
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-3">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${readPct}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-ghost">
            Previous
          </button>
          <span className="self-center text-sm text-muted">
            {page} / {totalPages}
          </span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="btn-ghost">
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default BroadcastHistory;
