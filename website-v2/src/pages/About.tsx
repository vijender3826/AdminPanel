import { DownloadBand } from "./Home";
import { usePageTitle } from "./usePageTitle";

export default function About() {
  usePageTitle("About — CollabSkool");
  return (
    <>
      <section className="page-hero dark glow">
        <div className="wrap">
          <p className="label">About CollabSkool</p>
          <h1 className="display page-title">Creators, brands and crew — finally in one room.</h1>
          <p className="lead page-lead">
            Creators struggled to show their real reach. Brands struggled to find the right talent. Videographers lived
            in DMs. CollabSkool puts all three in one app, with verified data and payments built in.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap about-grid">
          <div className="reveal">
            <p className="label muted">What we believe</p>
            <h2 className="h2">Real numbers. Fair pay. Less chasing.</h2>
          </div>
          <div className="about-points">
            {[
              ["Verified beats viral", "Brands decide on real Instagram data, not screenshots. Creators get offers that fit their audience."],
              ["Every role earns", "Influencers, videographers and editors all get paid for their part of the collab."],
              ["One place for the work", "Brief, chat, delivery and payment live together, so nothing gets lost in DMs."],
            ].map(([t, d]) => (
              <article key={t} className="about-point reveal">
                <h3 className="h3">{t}</h3>
                <p className="muted">{d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section dark">
        <div className="wrap founder reveal">
          <p className="label muted">Founder</p>
          <h2 className="h2">Vijender Reddy Sirrappu</h2>
          <p className="lead muted">
            Vijender started CollabSkool to build a place where every creator can grow, every brand can find the right
            voice, and every collab is fair to everyone involved.
          </p>
          <p className="label founder-badge">Collabskool Private Limited · Recognised by DPIIT, Startup India</p>
        </div>
      </section>

      <DownloadBand />
    </>
  );
}
