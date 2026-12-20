import { useEffect, useState } from "react";
import { API_URL, appLink, type RoleKey } from "../content";
import { Arrow } from "./Icons";

/**
 * Real brands, influencers and videographers on CollabSkool, from GET /api/web/showcase.
 * The API only returns active accounts with an approved profile (never demo or test accounts), so the
 * section stays honest: it shows nothing until real people are there, and grows as they join.
 * Every card opens the app (Play Store listing: "Open" if installed, "Install" if not).
 */

export interface ShowcaseCard {
  id: string;
  role: "influencer" | "brand" | "videographer";
  name: string;
  avatar?: string;
  cover?: string;
  city?: string;
  tags: string[];
  followers?: number;
  verified?: boolean;
}
type ShowcaseData = Record<RoleKey, ShowcaseCard[]>;

const GROUPS: Record<RoleKey, { singular: string; join: string }> = {
  influencers: { singular: "Influencer", join: "Join as an influencer" },
  brands: { singular: "Brand", join: "List your brand" },
  videographers: { singular: "Videographer", join: "Join as a videographer" },
};

// One request per page load, shared by every Showcase on the site.
let request: Promise<ShowcaseData | null> | null = null;
const loadShowcase = () => {
  if (!request) {
    request = fetch(`${API_URL}/api/web/showcase?limit=12`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j?.success ? (j.data as ShowcaseData) : null))
      .catch(() => null);
  }
  return request;
};

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function Card({ card }: { card: ShowcaseCard }) {
  const image = card.cover || card.avatar;
  const [broken, setBroken] = useState(false);
  const role = GROUPS[`${card.role}s` as RoleKey].singular;
  return (
    <a
      className={`sc-card sc-${card.role}`}
      href={appLink(`${card.role}_${card.id}`)}
      target="_blank"
      rel="noreferrer"
      aria-label={`${card.name}, ${role}${card.city ? ` in ${card.city}` : ""}. Open in the CollabSkool app`}
    >
      <span className={`sc-media${card.cover ? " is-cover" : ""}`}>
        {image && !broken ? (
          <img src={image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
        ) : (
          <span className="sc-initials" aria-hidden="true">
            {initials(card.name)}
          </span>
        )}
        {card.cover && card.avatar && !broken && <img className="sc-avatar" src={card.avatar} alt="" loading="lazy" />}
      </span>
      <span className="sc-body">
        <span className="sc-name">
          {card.name}
          {card.verified && (
            <svg className="sc-tick" viewBox="0 0 24 24" aria-label="Instagram verified" role="img">
              <path d="M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.6-1.1 3 1.1 3-2.8 1.6-.9 3.1-3.2-.3L12 22l-2.4-2.1-3.2.3-.9-3.1-2.8-1.6 1.1-3-1.1-3 2.8-1.6.9-3.1 3.2.3z" fill="currentColor" />
              <path d="M8.5 12.2l2.3 2.3 4.7-4.9" fill="none" stroke="var(--carbon)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
        <span className="sc-meta">
          {role}
          {card.city ? ` · ${card.city}` : ""}
        </span>
        {(card.followers || card.tags.length > 0) && (
          <span className="sc-tags">
            {card.followers ? <span className="sc-chip is-stat">{compact.format(card.followers)} followers</span> : null}
            {card.tags.map((t) => (
              <span key={t} className="sc-chip">
                {t}
              </span>
            ))}
          </span>
        )}
        <span className="sc-open">
          Open in app <Arrow />
        </span>
      </span>
    </a>
  );
}

function JoinCard({ role, alone }: { role: RoleKey; alone: boolean }) {
  const g = GROUPS[role];
  return (
    <a className="sc-card sc-join" href={appLink(`join_${role}`)} target="_blank" rel="noreferrer">
      <span className="sc-join-plus" aria-hidden="true">
        +
      </span>
      <span className="sc-name">{alone ? `Be the first ${g.singular.toLowerCase()}` : g.join}</span>
      <span className="sc-meta">Free to join</span>
      <span className="sc-open">
        Get the app <Arrow />
      </span>
    </a>
  );
}

interface ShowcaseProps {
  roles: RoleKey[];
  label: string;
  title: string;
  dark?: boolean;
  max?: number;
}

// A role keeps its "join" card until it has this many real profiles on show.
const JOIN_CARD_BELOW = 4;

/** Round-robin across roles so one grid mixes brands, influencers and videographers. */
const interleave = (lists: ShowcaseCard[][], max: number) => {
  const out: ShowcaseCard[] = [];
  for (let i = 0; out.length < max && lists.some((l) => i < l.length); i++) {
    for (const l of lists) if (i < l.length && out.length < max) out.push(l[i]);
  }
  return out;
};

export function Showcase({ roles, label, title, dark, max = 8 }: ShowcaseProps) {
  const [data, setData] = useState<ShowcaseData | null>(null);
  useEffect(() => {
    let alive = true;
    loadShowcase().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, []);

  const cards = data ? interleave(roles.map((r) => data[r] || []), max) : [];
  if (cards.length === 0) return null; // nothing real to show yet (or the API is unreachable)
  const shown = (r: RoleKey) => cards.filter((c) => `${c.role}s` === r).length;
  const joinRoles = roles.filter((r) => shown(r) < JOIN_CARD_BELOW);
  const headingId = `showcase-${roles.join("-")}`;

  return (
    <section className={`section showcase${dark ? " dark" : ""}`} aria-labelledby={headingId}>
      <div className="wrap">
        <div className="section-head">
          <p className="label muted">{label}</p>
          <h2 className="h2" id={headingId}>
            {title}
          </h2>
          <p className="muted">Tap a profile to continue in the CollabSkool app.</p>
        </div>
        <div className="sc-grid">
          {cards.map((c) => (
            <Card key={c.id} card={c} />
          ))}
          {joinRoles.map((r) => (
            <JoinCard key={r} role={r} alone={shown(r) === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}
