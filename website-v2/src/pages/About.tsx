import { DownloadBand } from "./Home";
import { usePageTitle } from "./usePageTitle";
import { Mascot } from "../components/Mascot";
import { Showcase } from "../components/Showcase";
import { FilmSection } from "../components/FilmSection";

const beliefs = [
  ["Show the work", "Portfolios and Instagram insights help a brand understand a creator’s style and audience."],
  ["Set expectations", "Campaign briefs describe what a brand needs, from the format of a reel to the shoot location."],
  ["Keep in touch", "Creators and brands can discuss the work in chat and track progress in the app."],
];

const journey = [
  ["It started with a simple idea", "CollabSkool was born from the belief that creators, brands and fans should not just coexist. They should collaborate in meaningful ways. Our founder envisioned a space where discovery, collaboration and growth happen effortlessly."],
  ["Bridging gaps in the creator world", "Creators struggled to showcase their work, connect with audiences and earn fairly from campaigns and shoutouts. Brands found it hard to discover the right talent, while users wanted deeper engagement. That is where CollabSkool became more than an idea. It became a mission."],
  ["Building the platform", "Built by a passionate team of creators and technologists, CollabSkool brings together trending reels, personalised shoutouts, brand campaigns and professional portfolios, designed to make collaboration simple, rewarding and meaningful."],
  ["Today and beyond", "CollabSkool is more than an app. It is a growing community where creativity meets opportunity. We move forward with one goal: empower creators, inspire users and enable brands through meaningful collaborations."],
];

export default function About() {
  usePageTitle("About — CollabSkool");
  return (
    <>
      <section className="page-hero dark glow info-stage">
        <div className="wrap">
          <p className="launch-label"><span aria-hidden="true">✦</span> About CollabSkool</p>
          <h1 className="display page-title">Who’s behind a collab?</h1>
          <p className="lead page-lead">
            CollabSkool is a next-generation collaboration platform built to connect users, creators, videographers, influencers and brands, all in one place.
          </p>
          <FilmSection />
        </div>
      </section>

      <section className="section about-intro">
        <div className="wrap about-intro-grid">
          <div className="reveal">
            <p className="label eyebrow">About us</p>
            <h2 className="h2">One place to discover, create and collaborate.</h2>
            <p className="lead muted">
              We make it easy to discover trending creators, watch engaging reels, request personalised shoutouts for special moments and build meaningful collaborations.
            </p>
            <p className="lead muted">
              Creators and videographers can showcase their work through professional profiles, earn through campaigns and grow with a community that supports them.
            </p>
          </div>
          <figure className="about-phones reveal">
            <div>
              <img src="/about/app-campaigns.webp" width="560" height="1028" loading="lazy" alt="Campaigns screen with featured videographers" />
              <img src="/about/app-home.webp" width="560" height="1028" loading="lazy" alt="Home screen with services and top creators" />
              <img src="/about/app-profile.webp" width="560" height="1028" loading="lazy" alt="Creator profile with a bio and photo grid" />
            </div>
            <figcaption className="muted">App screens with example profiles</figcaption>
          </figure>
        </div>
      </section>

      <section className="section dark founder-section">
        <div className="wrap founder-grid">
          <img className="founder-photo reveal" src="/about/founder.webp" width="415" height="336" loading="lazy" alt="Vijender Reddy Sirrappu" />
          <div className="founder reveal">
            <p className="label eyebrow">Meet the founder</p>
            <h2 className="h2">Vijender Reddy Sirrappu</h2>
            <p className="founder-role">Founder & Visionary of CollabSkool</p>
            <p className="lead muted">
              Driven by a passion for creativity and connection, Mr. Vijender believes in creating a platform that brings people together, where every voice can be heard, every creator can grow and every brand can shine.
            </p>
            <p className="label founder-badge">Collabskool Private Limited</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap about-grid">
          <div className="journey-head reveal">
            <p className="label eyebrow">Our story</p>
            <h2 className="h2">The journey of CollabSkool.</h2>
            <div className="dpiit">
              <p className="label">Approved by</p>
              <img src="/about/dpiit.webp" width="265" height="92" loading="lazy" alt="DPIIT #startupindia" />
            </div>
          </div>
          <ol className="journey">
            {journey.map(([title, text], i) => (
              <li key={title} className="reveal">
                <span className="journey-num" aria-hidden="true">{i + 1}</span>
                <h3 className="h3">{title}</h3>
                <p className="muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section role-benefits">
        <div className="wrap about-grid">
          <div className="reveal">
            <p className="label eyebrow">What we believe</p>
            <h2 className="h2">How we bring people together.</h2>
            <Mascot pose="wave" />
          </div>
          <div className="about-points">
            {beliefs.map(([title, text]) => (
              <article key={title} className="about-point reveal">
                <h3 className="h3">{title}</h3>
                <p className="muted">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <Showcase dark roles={["influencers", "brands", "videographers"]} title="Inside the marketplace." />
      <DownloadBand />
    </>
  );
}
