import { useEffect, useState } from "react";
import { API_URL, type RoleKey } from "../content";
import { Arrow } from "./Icons";
import { profileLink, isProfileId, type ProfileRole } from "../profiles";

interface Card {
  id: string;
  role: ProfileRole;
  name: string;
  city?: string;
  avatar?: string;
  tags: string[];
  followers?: number;
  verified?: boolean;
}
type ShowcaseData = Record<RoleKey, Card[]>;
const groups = ["influencers", "brands", "videographers"] as const;
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

// Enforce the cap and allowlist here too, including during rollout of the new API.
function parseGroup(value: unknown, group: RoleKey): Card[] {
  if (!Array.isArray(value)) throw new Error("Missing profile group");
  const seen = new Set<string>();
  const result: Card[] = [];
  for (const item of value) {
    if (!item || item.sample || !isProfileId(item.id) || item.role + "s" !== group ||
        seen.has(item.id) || typeof item.name !== "string" || !item.name.trim()) continue;
    const source = typeof item.avatar === "string" ? item.avatar : "";
    const avatar = source.startsWith("/uploads/") ? API_URL + source :
      /^https:\/\/[^\s@/?#]+\//i.test(source) ? source : undefined;
    const verified = group === "influencers" && item.verified === true;
    result.push({
      id: item.id, role: item.role, name: item.name.trim(), avatar, verified,
      city: typeof item.city === "string" ? item.city : undefined,
      tags: Array.isArray(item.tags) ? item.tags.filter((t: unknown) => typeof t === "string").slice(0, 2) : [],
      followers: verified && Number.isSafeInteger(item.followers) && item.followers > 0 ? item.followers : undefined,
    });
    seen.add(item.id);
    if (result.length === 2) break;
  }
  return result;
}

async function loadShowcase(signal: AbortSignal) {
  const response = await fetch(`${API_URL}/api/web/showcase?limit=2`, { signal, referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error("Showcase unavailable");
  const json = await response.json();
  if (json?.success !== true) throw new Error("Unavailable");
  return Object.fromEntries(groups.map(key => [key, parseGroup(json.data[key], key)])) as ShowcaseData;
}

function Profile({ card }: { card: Card }) {
  const [broken, setBroken] = useState(false);
  return (
    <a className={`sc-card sc-${card.role}`} href={profileLink(card.role, card.id)}
      aria-label={`Open ${card.name}, ${card.role} in CollabSkool, or get the app`}>
      <span className="sc-media">
        {card.avatar && !broken
          ? <img src={card.avatar} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
          : <span className="sc-initials">{card.name.split(/\s+/).slice(0,2).map(w => w[0].toUpperCase()).join("")}</span>}
      </span>
      <span className="sc-body">
        <span className="sc-name">{card.name}
          {card.verified && <span className="sc-tick" title="Instagram connected" aria-label="Instagram connected"> ✓</span>}
        </span>
        <span className="sc-meta">{card.role}{card.city && ` · ${card.city}`}</span>
        <span className="sc-tags">
          {card.followers && <span className="sc-chip is-stat">{compact.format(card.followers)} followers</span>}
          {card.tags.map((tag,i) => <span key={i} className="sc-chip">{tag}</span>)}
        </span>
        <span className="sc-open">View in app <Arrow /></span>
      </span>
    </a>
  );
}

export function Showcase({ roles, title, dark }: { roles: RoleKey[]; title: string; dark?: boolean }) {
  const [attempt, retry] = useState(0);
  const [data, setData] = useState<ShowcaseData | "failed" | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 8000);
    loadShowcase(controller.signal)
      .then(result => { if (active) setData(result); })
      .catch(() => { if (active) setData("failed"); })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [attempt]);

  const cards = data && data !== "failed"
    ? [0, 1].flatMap(i => roles.flatMap(r => data[r][i] ? [data[r][i]] : [])) : [];
  return (
    <section className={`section showcase${dark ? " dark" : ""}`} aria-labelledby="showcase-title">
      <div className={cards.length === 1 ? "wrap single-profile" : "wrap"}>
        <div className="section-head">
          <p className="label eyebrow">In the marketplace</p>
          <h2 className="h2" id="showcase-title">{title}</h2>
          <p role="status" className="muted">
            {!data ? "Loading profiles…" : data === "failed" ? "Profiles are temporarily unavailable."
              : cards.length === 0 ? "No featured profiles to show yet."
              : "Open a profile in CollabSkool or get the app to explore more."}
          </p>
          {data === "failed" && <button className="btn btn-ghost" onClick={() => { setData(null); retry(n => n + 1); }}>Try again</button>}
        </div>
        {cards.length > 0 && <div className="sc-grid">{cards.map(card =>
          <Profile key={card.role + card.id} card={card} />)}</div>}
      </div>
    </section>
  );
}
