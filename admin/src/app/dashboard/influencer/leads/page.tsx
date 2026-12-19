"use client";

import { useCallback, useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import Wrapper from "@/components/common/Wrapper";

type Lead = {
  username: string; fullName: string; profileUrl: string; sourceUrl: string;
  profileImageUrl: string; profileImageSourceUrl: string; niche: string;
  city: string; state: string; followersReported: string;
};
type Listing = { records: Lead[]; total: number; limit: number };
const path = "/api/admin/creator-leads";

async function request<T>(suffix: string, options?: RequestInit): Promise<T> {
  const base = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, "") ?? "";
  const token = localStorage.getItem("adminToken");
  if (!token) throw new Error("Sign in as an administrator.");
  const response = await fetch(base + path + suffix, {
    ...options, cache: "no-store", headers: {
      Authorization: "Bearer " + token, "Content-Type": "application/json",
    },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || "Request failed.");
  return body;
}

function LeadWorkspace() {
  const [listing, setListing] = useState<Listing | null>(null);
  const [page, setPage] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState(false);
  const refresh = useCallback(async () => {
    try { setListing(await request<Listing>("?page=" + page)); }
    catch (err) { setError((err as Error).message); }
  }, [page]);
  useEffect(() => { void refresh(); }, [refresh]);

  async function upload() {
    if (!file || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (file.size > 512000) throw new Error("Select a CSV smaller than 512 KB.");
      const stats = await request<{inserted: number; matched: number; duplicates: number}>("/import",
        { method: "POST", body: JSON.stringify({ csv: await file.text() }) });
      setNotice(stats.inserted + " added, " + stats.matched + " matched, " + stats.duplicates + " duplicate rows skipped.");
      await refresh();
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <Wrapper><section className="space-y-4 p-4">
    <h1 className="text-2xl font-semibold">Private creator leads</h1>
    <p>Unverified Instagram prospects for admin research. They are not registered users or approved marketplace creators.</p>
    <div className="flex flex-wrap items-center gap-3">
      <input aria-label="Creator leads CSV" type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <button type="button" className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50"
        disabled={!file || busy} onClick={() => void upload()}>{busy ? "Importing..." : "Import private CSV"}</button>
      <label><input type="checkbox" checked={photos} onChange={(e) => setPhotos(e.target.checked)} /> Load photos from external sources</label>
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert" className="text-red-600">{error}</p>}
    {listing && <><p>{listing.total} private leads</p>
      <div className="overflow-x-auto"><table className="w-full border-collapse text-left">
        <thead><tr>{["Creator", "Niche", "Location", "Reported followers", "Sources"].map((label) => <th key={label} className="border-b p-3">{label}</th>)}</tr></thead>
        <tbody>{listing.records.map((lead) => <tr key={lead.username} className="border-b">
          <td className="p-3">{photos && lead.profileImageUrl && <img className="mb-2 h-10 w-10 rounded-full object-cover" src={lead.profileImageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />}
            <a className="underline" href={lead.profileUrl} target="_blank" rel="noreferrer">{lead.fullName || lead.username}</a><div>@{lead.username}</div></td>
          <td className="p-3">{lead.niche}</td><td className="p-3">{[lead.city, lead.state].filter(Boolean).join(", ") || "Not confirmed"}</td>
          <td className="p-3">{lead.followersReported || "Not confirmed"}</td>
          <td className="p-3"><a className="underline" href={lead.sourceUrl} target="_blank" rel="noreferrer">Discovery source</a>
            {lead.profileImageSourceUrl && <div><a className="underline" href={lead.profileImageSourceUrl} target="_blank" rel="noreferrer">Photo source</a></div>}</td>
        </tr>)}</tbody>
      </table></div>
      {listing.total === 0 && <p>No leads yet. Import the Instagram shortlist CSV to get started.</p>}
      <div className="flex gap-4"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}</span><button disabled={page * listing.limit >= listing.total} onClick={() => setPage(page + 1)}>Next</button></div>
    </>}
  </section></Wrapper>;
}

export default function Page() { return <AuthGuard><LeadWorkspace /></AuthGuard>; }

