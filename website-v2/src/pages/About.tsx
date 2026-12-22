import { DownloadBand } from "./Home";
import { usePageTitle } from "./usePageTitle";
import { Showcase } from "../components/Showcase";
import { FilmSection } from "../components/FilmSection";

export default function About() {
  usePageTitle("About — CollabSkool");
  return (
    <>
      <section className="page-hero dark glow info-stage">
        <div className="wrap">
          <p className="launch-label"><span aria-hidden="true">✦</span> About CollabSkool</p>
          <h1 className="display page-title">Who’s behind a collab?</h1>
          <p className="lead page-lead">
            A brand with a brief, a creator who knows their audience and a videographer who can bring an idea to life. CollabSkool gives them a place to work together.
          </p>
          <FilmSection />
        </div>
      </section>

      <section className="section">
        <div className="wrap about-grid">
          <div className="reveal">
            <p className="label muted">What we believe</p>
            <h2 className="h2">How we bring people together.</h2>
          </div>
          <div className="about-points">
            {[
              ["Show the work", "Portfolios and Instagram insights help a brand understand a creator’s style and audience."],
              ["Set expectations", "Campaign briefs describe what a brand needs, from the format of a reel to the shoot location."],
              ["Keep in touch", "Creators and brands can discuss the work in chat and track progress in the app."],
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
          <p className="label founder-badge">Collabskool Private Limited</p>
        </div>
      </section>

      <Showcase dark roles={["influencers", "brands", "videographers"]} title="Inside the marketplace." />
      <DownloadBand />
    </>
  );
}
