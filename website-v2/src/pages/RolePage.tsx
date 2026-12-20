import { Link } from "react-router-dom";
import { Arrow, PlayIcon } from "../components/Icons";
import { PLAY_STORE_URL, ROLES, type RoleKey } from "../content";
import { DownloadBand } from "./Home";
import { Showcase } from "../components/Showcase";
import { usePageTitle } from "./usePageTitle";

// Each role page shows who that role works with on CollabSkool.
const COUNTERPARTS: Record<RoleKey, { roles: RoleKey[]; title: string }> = {
  influencers: { roles: ["brands"], title: "Brands on CollabSkool." },
  brands: { roles: ["influencers", "videographers"], title: "Creators and videographers on CollabSkool." },
  videographers: { roles: ["brands", "influencers"], title: "Brands and creators on CollabSkool." },
};

export default function RolePage({ role }: { role: RoleKey }) {
  const r = ROLES.find((x) => x.key === role)!;
  const others = ROLES.filter((x) => x.key !== role);
  usePageTitle(`For ${r.name.toLowerCase()}s — CollabSkool`);

  return (
    <>
      <section className={`page-hero dark glow role-hero-${r.key}`}>
        <div className="wrap">
          <p className="label">
            {r.num} / For {r.name.toLowerCase()}s
          </p>
          <h1 className="display page-title">{r.headline}</h1>
          <p className="lead page-lead">{r.intro}</p>
          <a className="btn btn-accent" href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
            <PlayIcon /> {r.cta}
          </a>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="label muted">What you get</p>
            <h2 className="h2">Built for {r.name.toLowerCase()}s.</h2>
          </div>
          <div className="perks">
            {r.perks.map((p, i) => (
              <article key={p.title} className="perk reveal">
                <span className="label muted">0{i + 1}</span>
                <h3 className="h3">{p.title}</h3>
                <p className="muted">{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section dark">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="label muted">Get started</p>
            <h2 className="h2">Three steps.</h2>
          </div>
          <ol className="steps">
            {r.steps.map((s, i) => (
              <li key={s} className="step reveal">
                <span className="step-num">0{i + 1}</span>
                <h3 className="h3">{s}</h3>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Showcase
        roles={COUNTERPARTS[role].roles}
        label="On CollabSkool now"
        title={COUNTERPARTS[role].title}
      />

      <section className="section">
        <div className="wrap">
          <p className="label muted">Not a {r.name.toLowerCase()}?</p>
          <div className="other-roles">
            {others.map((o) => (
              <Link key={o.key} to={`/${o.key}`} className="other-role reveal">
                <span className="h2">{o.name}s</span>
                <Arrow />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <DownloadBand />
    </>
  );
}
