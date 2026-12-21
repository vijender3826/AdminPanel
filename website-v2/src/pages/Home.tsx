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

const roleIcons = {
  influencers: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17" cy="7" r=".6" /></>,
  brands: <><path d="M4 8h16l1 13H3L4 8Z" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  videographers: <><rect x="2" y="5" width="13" height="14" rx="3" /><path d="m15 10 7-4v12l-7-4Z" /></>,
};

export default function Home() {
  usePageTitle("CollabSkool — Brand collabs for creators in India");
  return (
    <>
      <section className="hero dark">
        <div className="wrap">
          <div className="hero-grid">
            <div className="hero-copy">
              <p className="label eyebrow">Creator marketplace for India</p>
              <h1 className="display">
                Find your<br />next <span>collab.<svg viewBox="0 0 300 24" aria-hidden="true" preserveAspectRatio="none">
                  <path d="M3 20C71 2 193 -5 296 10Q300 13 292 13C174 8 83 15 7 24Q0 24 3 20Z"/>
                </svg></span>
              </h1>
              <p className="lead hero-lead">
                Apply to brand campaigns, hire creators and book videographers across India. All in one app.
              </p>
              <StoreLinks placement="hero" />
              <FilmSection />
            </div>
            <CampaignArt />
          </div>
          <nav className="roles" aria-label="Explore by role">
            {ROLES.map(r => (
              <Link to={`/${r.key}`} className="role-link" key={r.key}>
                <svg className="role-icon" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor"
                  fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{roleIcons[r.key]}</svg>
                <span><strong>For {r.name.toLowerCase()}s</strong><small>{r.short}</small></span>
                <Arrow />
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <PhoneDemo />
      <Showcase dark roles={["influencers", "brands", "videographers"]} title="Featured profiles." />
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
