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
function parseGroup(value: unknown, group: RoleKey, example: boolean): Card[] {
  if (!Array.isArray(value)) throw new Error("Missing profile group");
  const seen = new Set<string>();
  const result: Card[] = [];
  for (const item of value) {
    if (!item || (example ? item.sample !== true : !!item.sample) || !isProfileId(item.id) || item.role + "s" !== group ||
        seen.has(item.id) || typeof item.name !== "string" || !item.name.trim()) continue;
    const source = typeof item.avatar === "string" ? item.avatar : "";
    const avatar = source.startsWith("/uploads/") ? API_URL + source :
      /^https:\/\/[^\s@/?#]+\//i.test(source) ? source : undefined;
    const verified = !example && group === "influencers" && item.verified === true;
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
  const response = await fetch(`${API_URL}/api/web/showcase?limit=2&examples=1`, { signal, referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error("Showcase unavailable");
  const json = await response.json();
  if (json?.success !== true) throw new Error("Unavailable");
  const parse = (source: Record<string, unknown>, example: boolean) =>
    Object.fromEntries(groups.map(key => [key, parseGroup(source[key], key, example)])) as ShowcaseData;
  return { members: parse(json.data, false), examples: json.examples ? parse(json.examples, true) : null };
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
  const [data, setData] = useState<Awaited<ReturnType<typeof loadShowcase>> | "failed" | null>(null);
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

  const select = (source: ShowcaseData | null) => source
    ? [0, 1].flatMap(i => roles.flatMap(r => source[r][i] ? [source[r][i]] : [])) : [];
  const cards = data && data !== "failed" ? select(data.members) : [];
  const examples = data && data !== "failed" ? select(data.examples)
    .filter(e => !cards.some(c => c.id === e.id && c.role === e.role)) : [];
  const grid = (items: Card[]) => <div className="sc-grid">{items.map(card =>
    <Profile key={card.role + card.id} card={card} />)}</div>;
  return (
    <section className={`section showcase${dark ? " dark" : ""}`} id="profiles" aria-labelledby="showcase-title">
      <div className={roles.length > 1 && cards.length === 1 ? "wrap featured-member" : "wrap"}>
        <div className="section-head">
          <p className="label eyebrow">{cards.length ? "In the marketplace" : "Inside the app"}</p>
          <h2 className="h2" id="showcase-title">{title}</h2>
          <p role="status" className="muted">
            {!data ? "Loading profiles…" : data === "failed" ? "Profiles are temporarily unavailable."
              : !cards.length && !examples.length ? "No featured profiles to show yet."
              : !cards.length ? "Explore fictional example profiles from the app."
              : "Open a profile in CollabSkool or get the app to explore more."}
          </p>
          {data === "failed" && <button className="btn btn-ghost" onClick={() => { setData(null); retry(n => n + 1); }}>Try again</button>}
        </div>
        {!!cards.length && grid(cards)}
        {!!examples.length && <div className="sc-examples">
          {!!cards.length && <h3 className="h3">Fictional examples from the app</h3>}
          {grid(examples)}
        </div>}
      </div>
    </section>
  );
}
