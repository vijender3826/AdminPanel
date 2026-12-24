import { FilmSection } from "./FilmSection";
import { ReelRow } from "./ReelRow";
import { GetApp } from "./StoreLinks";

export function Hero() {
  return (
    <section className="hero dark">
      <div className="hero-copy">
        <p className="hero-badge">Influencer marketing app for India</p>
        <h1 className="hero-title">
          <span>Where creators</span> <span>meet brands.</span>
        </h1>
        <p className="hero-sub">Find a campaign, hire a creator or book a shoot. All in one app.</p>
      </div>

      <ReelRow />

      <div className="hero-cta">
        <div className="hero-ring">
          <GetApp className="hero-btn" />
          <span className="free" aria-hidden="true">
            <span className="note">Free to<br />download</span>
            <svg className="doodle" viewBox="0 0 90 50">
              <path pathLength={1} d="M4 32C24 44 52 40 80 22" /><path pathLength={1} d="M62 16Q72 20 82 20Q78 30 77 40" />
            </svg>
          </span>
        </div>
        <FilmSection />
      </div>

      <div className="hero-notes" aria-hidden="true">
        <svg className="doodle dashes" viewBox="0 0 60 60"><path pathLength={1} d="M8 40Q14 22 26 8" /><path pathLength={1} d="M30 52Q36 34 50 20" /></svg>
        <span className="note seen">Be seen<br />with reels</span>
        <svg className="doodle swoop" viewBox="0 0 120 150">
          <path pathLength={1} d="M84 6C112 40 96 84 62 78C38 73 48 44 68 56C92 72 62 118 26 134" />
          <path pathLength={1} d="M44 112Q34 126 24 135Q40 137 54 142" />
        </svg>
      </div>
    </section>
  );
}
