import { Link } from "react-router-dom";
import { StoreLinks } from "../components/StoreLinks";
import { Arrow } from "../components/Icons";
import { ROLES, type RoleKey } from "../content";
import { DownloadBand } from "./Home";
import { Showcase } from "../components/Showcase";
import { usePageTitle } from "./usePageTitle";
import { Faq } from "../components/Faq";
import { Mascot } from "../components/Mascot";
import { useState } from "react";

const stories = {
  influencers: {
    image: "fashion", category: "Fashion", caption: "Style a new collection",
    formats: [["Paid", "Film a styling reel and agree on a fee before you start."],
      ["Barter", "Choose a look to keep in exchange for a try-on video."]],
  },
  brands: {
    image: "beauty", category: "Beauty", caption: "Launch a skincare line",
    formats: [["Creator", "Invite creators to show how the product fits their daily routine."],
      ["Video crew", "Book a shoot for close-ups, texture shots and a vertical edit."]],
  },
  videographers: {
    image: "film", category: "Production", caption: "Capture a launch event",
    formats: [["Shoot", "Capture the venue, the product reveal and audience reactions."],
      ["Edit", "Cut event footage into a 30-second reel with captions."]],
  },
};

function BriefPreview({ role }: { role: RoleKey }) {
  const { image, category, caption, formats } = stories[role];
  const [choice, setChoice] = useState(0);
  return (
    <div className="brief-preview">
      <div className="brief-photo">
        <img src={`/editorial/${image}.jpg`} alt="" width="582" height="878" />
        <span className="brief-category"><span aria-hidden="true">✦</span> {category}</span>
      </div>
      <div className="brief-note">
        <p className="label">Example brief</p>
        <h2 className="h3">{caption}</h2>
        <div role="group" aria-label="Explore brief types">
          {formats.map(([format], i) => <button key={format} aria-pressed={choice === i}
            onClick={() => setChoice(i)}>{format}</button>)}
        </div>
        <p aria-live="polite">{formats[choice][1]}</p>
      </div>
    </div>
  );
}

export default function RolePage({ role }: { role: RoleKey }) {
  const r = ROLES.find((x) => x.key === role)!;
  const others = ROLES.filter((x) => x.key !== role);
  usePageTitle(`For ${r.name.toLowerCase()}s — CollabSkool`);

  return (
    <>
      <section className={`page-hero dark glow role-stage role-hero-${r.key}`}>
        <div className="wrap stage-grid">
          <div>
          <p className="launch-label"><span aria-hidden="true">✦</span> For {role === "influencers" ? "creators" : r.name.toLowerCase() + "s"}</p>
          <h1 className="display page-title">{r.headline}</h1>
          <p className="lead page-lead">{r.intro}</p>
          <StoreLinks placement={r.key} />
          <a className="jump-link" href="#profiles">Explore {r.name.toLowerCase()} profiles <span aria-hidden="true">↓</span></a>
          </div>
          <BriefPreview role={role} />
        </div>
      </section>

      <Showcase dark roles={[role]} title={`${r.name} profiles.`} />

      <section className="section role-benefits">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="label eyebrow">What you get</p>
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

      <section className="section dark process">
        <div className="wrap">
          <div className="mascot-row process-head">
          <div className="section-head reveal">
            <p className="label muted">Get started</p>
            <h2 className="h2">{role === "brands" ? "Launch a campaign." : role === "influencers" ? "Apply for a collab." : "Apply for a shoot."}</h2>
          </div>
          <Mascot pose={({ influencers: "phone", brands: "megaphone", videographers: "camera" } as const)[role]} />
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

      <section className="section">
        <div className="wrap faq-grid">
          <div className="section-head">
            <p className="label eyebrow">Before you start</p>
            <h2 className="h2">Common questions.</h2>
            <Link className="jump-link" to="/blog">Read the guides <Arrow /></Link>
          </div>
          <Faq />
        </div>
      </section>

      <section className="section explore-next">
        <div className="wrap">
          <p className="label muted">Explore another role</p>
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
