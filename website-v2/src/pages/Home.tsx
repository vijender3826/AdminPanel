import { Link } from "react-router-dom";
import { Arrow } from "../components/Icons";
import { PhoneDemo } from "../components/PhoneDemo";
import { CampaignArt } from "../components/CampaignArt";
import { FilmSection } from "../components/FilmSection";
import { Faq } from "../components/Faq";
import { Showcase } from "../components/Showcase";
import { StoreLinks } from "../components/StoreLinks";
import { ROLES } from "../content";
import { usePageTitle } from "./usePageTitle";

const paths = {
  influencers: ["I’m a creator", "Find campaigns that fit your audience and apply to work with brands.", "Explore campaigns"],
  brands: ["I’m a brand", "Post a brief, compare portfolios and choose your campaign team.", "Plan a campaign"],
  videographers: ["I’m a videographer", "Show your best work and find brands looking for a shoot.", "Find shoots"],
};

const roleIcons = {
  influencers: <><path d="M10 4c1.4 6 2 6.7 8 8-6 1.4-6.6 2-8 8-1.4-6-2-6.6-8-8 6-1.3 6.6-2 8-8Z" /><path d="M19 2v6m-3-3h6m-2 11v4m-2-2h4" /></>,
  brands: <><rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12q10 4 20 0M12 13v3" /></>,
  videographers: <><rect x="2" y="5" width="13" height="14" rx="3" /><path d="m15 10 7-4v12l-7-4Z" /></>,
};

function Orbit() {
  return (
    <div className="orbit" aria-hidden="true">
      <div className="rings"><i /><i /><i /></div>
      <svg className="stardust" viewBox="0 0 1260 540" preserveAspectRatio="xMidYMid slice">
        {Array.from({ length: 100 }, (_, i) => (
          <circle key={i} cx={(i * 193 + i ** 2 * 9) % 1260} cy={(i * 293 + i ** 3) % 540}
            r={i % 6 === 0 ? 1.35 : .8} opacity={.18 + i % 5 * .085} />
        ))}
      </svg>
      <span className="satellite collabs"><img src="/editorial/fashion.jpg" alt="" />Paid collabs</span>
      <span className="satellite talent"><b>✦</b> Hire creators</span>
      <span className="satellite barter"><b>⇄</b> Barter deals</span>
      <span className="satellite shoots"><img src="/editorial/film.jpg" alt="" />Video shoots</span>
    </div>
  );
}

export default function Home() {
  usePageTitle("CollabSkool — Brand collabs for creators in India");
  return (
    <>
      <section className="launch dark">
        <div className="wrap">
          <div className="launch-copy">
            <Orbit />
            <p className="launch-label"><span aria-hidden="true">✦</span> Creator marketplace for India</p>
            <h1 className="display">Where creators<br /><span>meet brands.</span></h1>
            <p className="launch-sub">Find a campaign, hire a creator or book a shoot. All in one app.</p>
            <FilmSection />
          </div>
          <nav className="roles" aria-label="Explore by role">
            {ROLES.map(r => (
              <Link to={`/${r.key}`} className="role-link" key={r.key}>
                <svg className="role-icon" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor"
                  fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{roleIcons[r.key]}</svg>
                <strong>{paths[r.key][0]}</strong>
                <span className="role-intro">{paths[r.key][1]}</span>
                <span className="card-action">{paths[r.key][2]} <Arrow /></span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <section className="campaigns dark">
        <div className="wrap campaigns-layout">
          <div className="reveal">
            <p className="label eyebrow">Inside CollabSkool</p>
            <h2 className="h2">From a brief to a finished reel.</h2>
            <p className="lead muted">Explore creative work, agree on the details in chat and track your campaign from your phone.</p>
            <StoreLinks placement="hero" />
          </div>
          <CampaignArt />
        </div>
      </section>
      <Showcase dark roles={["influencers", "brands", "videographers"]} title="Featured profiles." />
      <PhoneDemo />
      <section className="upcoming dark" id="autodm">
        <div className="wrap">
          <div className="section-head">
            <p className="label eyebrow">Coming soon</p>
            <h2 className="h2">AutoDM</h2>
            <p className="lead muted">Automated Instagram replies are planned for CollabSkool. This feature isn’t available yet.</p>
            <Link to="/auto-dm" className="jump-link">What’s planned <Arrow /></Link>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap faq-grid">
          <div className="section-head reveal">
            <p className="label eyebrow">Questions</p>
            <h2 className="h2">Before you join.</h2>
            <Link to="/contact" className="btn btn-carbon faq-cta">Contact us <Arrow /></Link>
          </div>
          <Faq />
        </div>
      </section>
      <DownloadBand />
    </>
  );
}

export function DownloadBand() {
  return (
    <section className="section glow dark download">
      <div className="wrap download-inner reveal">
        <p className="label">For creators, brands and videographers</p>
        <h2 className="display download-title">Get CollabSkool.</h2>
        <StoreLinks placement="download" />
      </div>
    </section>
  );
}
