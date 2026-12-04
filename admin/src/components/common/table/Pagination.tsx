import { useEffect, useState } from "react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
} from "react-icons/fi";

interface Paginate {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
}

interface PaginationProps {
  paginate: Paginate;
  fetchFilteredData: (params: { page?: number; limit?: number }) => void;
}

const pageWindow = (current: number, total: number): Array<number | "…"> => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | "…"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
};

const Pagination: React.FC<PaginationProps> = ({ paginate, fetchFilteredData }) => {
  const data = {
    totalItems: paginate?.totalItems ?? 0,
    totalPages: Math.max(paginate?.totalPages ?? 1, 1),
    currentPage: paginate?.currentPage ?? 1,
    itemsPerPage: paginate?.itemsPerPage ?? 10,
  };
  const [jump, setJump] = useState(String(data.currentPage));
  useEffect(() => setJump(String(data.currentPage)), [data.currentPage]);

  const go = (page: number) => {
    if (page < 1 || page > data.totalPages || page === data.currentPage) return;
    fetchFilteredData({ page });
  };

  const from = data.totalItems === 0 ? 0 : (data.currentPage - 1) * data.itemsPerPage + 1;
  const to = Math.min(data.currentPage * data.itemsPerPage, data.totalItems);
  const navBtn =
    "flex h-8 min-w-8 items-center justify-center rounded-lg border border-line bg-surface px-2 text-sm text-muted transition hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="card mt-3 flex flex-col items-center justify-between gap-3 px-4 py-3 sm:flex-row">
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>
          Showing <b className="text-content">{from}</b>–<b className="text-content">{to}</b> of{" "}
          <b className="text-content">{data.totalItems}</b>
        </span>
        <span className="hidden h-4 w-px bg-line sm:block" />
        <label className="hidden items-center gap-2 sm:flex">
          Rows
          <select
            value={data.itemsPerPage}
            onChange={(e) => fetchFilteredData({ limit: Number(e.target.value), page: 1 })}
            className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-sm text-content outline-none"
          >
            {[10, 20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1">
        <button className={navBtn} onClick={() => go(1)} disabled={data.currentPage === 1} title="First page">
          <FiChevronsLeft />
        </button>
        <button className={navBtn} onClick={() => go(data.currentPage - 1)} disabled={data.currentPage === 1} title="Previous">
          <FiChevronLeft />
        </button>
        {pageWindow(data.currentPage, data.totalPages).map((p, i) =>
          p === "…" ? (
            <span key={`gap-${i}`} className="px-1 text-soft">
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => go(p)}
              className={
                p === data.currentPage
                  ? "flex h-8 min-w-8 items-center justify-center rounded-lg bg-brand px-2 text-sm font-bold text-white shadow"
                  : navBtn
              }
            >
              {p}
            </button>
          ),
        )}
        <button
          className={navBtn}
          onClick={() => go(data.currentPage + 1)}
          disabled={data.currentPage === data.totalPages}
          title="Next"
        >
          <FiChevronRight />
        </button>
        <button
          className={navBtn}
          onClick={() => go(data.totalPages)}
          disabled={data.currentPage === data.totalPages}
          title="Last page"
        >
          <FiChevronsRight />
        </button>
        {data.totalPages > 7 && (
          <form
            className="ml-2 hidden items-center gap-1 md:flex"
            onSubmit={(e) => {
              e.preventDefault();
              go(Math.min(Math.max(parseInt(jump, 10) || 1, 1), data.totalPages));
            }}
          >
            <input
              value={jump}
              onChange={(e) => setJump(e.target.value.replace(/\D/g, ""))}
              className="h-8 w-12 rounded-lg border border-line bg-surface-2 text-center text-sm text-content outline-none"
              aria-label="Go to page"
            />
            <button type="submit" className={navBtn}>
              Go
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Pagination;
