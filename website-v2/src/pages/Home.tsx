import { Link } from "react-router-dom";
import { Arrow, PlayIcon } from "../components/Icons";
import { PhoneDemo } from "../components/PhoneDemo";
import { FilmSection } from "../components/FilmSection";
import { Faq } from "../components/Faq";
import { Showcase } from "../components/Showcase";
import { FEATURES, PLAY_STORE_URL, ROLES } from "../content";
import { usePageTitle } from "./usePageTitle";

export default function Home() {
  usePageTitle("CollabSkool — Brand collabs for creators in India");
  return (
    <>
      {/* HERO */}
      <section className="hero glow dark">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="label hero-kicker">Influencers + Brands + Videographers</p>
            <h1 className="display">
              Collabs
              <br />
              that pay.
            </h1>
            <p className="lead hero-lead">
              CollabSkool is the app where creators get verified with Instagram, brands post paid campaigns and
              videographers get booked for the shoot.
            </p>
            <div className="hero-actions">
              <a className="btn btn-accent" href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
                <PlayIcon /> Get it on Google Play
              </a>
              <Link className="btn btn-ghost" to="/brands">
                I'm a brand <Arrow />
              </Link>
            </div>
          </div>
          <div className="hero-visual">
            <PhoneDemo />
          </div>
        </div>
        <div className="wrap hero-foot label">
          <span>Made in India</span>
          <span>Free to join</span>
          <span>Official Instagram login</span>
        </div>
      </section>

      {/* FILM: the whole workflow, right below the phone */}
      <FilmSection />

      {/* ROLES */}
      <section className="section">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="label muted">01 / Pick your side</p>
            <h2 className="h2">Three roles. One app.</h2>
          </div>
          <div className="roles">
            {ROLES.map((r) => (
              <Link key={r.key} to={`/${r.key}`} className={`role-card reveal role-${r.key}`}>
                <span className="label">{r.num}</span>
                <span className="role-name">{r.name}</span>
                <span className="role-short">{r.short}</span>
                <span className="role-go">
                  See how it works <Arrow />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section dark">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="label muted">02 / How it works</p>
            <h2 className="h2">From signup to paid in three steps.</h2>
          </div>
          <ol className="steps">
            {[
              ["Sign up with your mobile", "Pick Influencer, Brand or Videographer. Verify with an OTP. That's the whole form."],
              ["Show what you've got", "Creators connect Instagram. Videographers upload a portfolio. Brands post a brief."],
              ["Collab and get paid", "Agree on the work in chat, deliver, and the money lands in your wallet."],
            ].map(([t, d], i) => (
              <li key={t} className="step reveal">
                <span className="step-num">0{i + 1}</span>
                <h3 className="h3">{t}</h3>
                <p className="muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="label muted">03 / Inside the app</p>
            <h2 className="h2">Everything a collab needs. Nothing it doesn't.</h2>
          </div>
          <div className="features">
            {FEATURES.map((f) => (
              <article key={f.title} className="feature reveal">
                <p className="label feature-label">{f.label}</p>
                <h3 className="h3">{f.title}</h3>
                <p className="muted">{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* INSTAGRAM TRUST BAND */}
      <section className="section accent-bg band">
        <div className="wrap band-grid">
          <p className="label">04 / Real numbers</p>
          <h2 className="h2 reveal">No screenshots. No fake followers. Just your Instagram, verified.</h2>
          <p className="lead reveal">
            Creators connect with the official Instagram login. We read the profile and insights — we never post,
            comment or message for you, and you can disconnect any time.
          </p>
        </div>
      </section>

      {/* PROFILES: real accounts first; demo accounts only as labelled samples */}
      <Showcase
        dark
        roles={["brands", "influencers", "videographers"]}
        label="05 / Profiles"
        title="Brands, creators and crews."
      />

      {/* FAQ */}
      <section className="section">
        <div className="wrap faq-grid">
          <div className="section-head reveal">
            <p className="label muted">06 / Questions</p>
            <h2 className="h2">Quick answers.</h2>
            <Link to="/contact" className="btn btn-carbon faq-cta">
              Ask us anything <Arrow />
            </Link>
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
        <p className="label">Your next collab is one tap away</p>
        <h2 className="display download-title">Get CollabSkool.</h2>
        <a className="btn btn-accent" href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
          <PlayIcon /> Get it on Google Play
        </a>
      </div>
    </section>
  );
}
