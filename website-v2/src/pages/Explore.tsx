import { GuideCover } from "../components/GuideCover";
import { GUIDES } from "../guides";
import { Link } from "react-router-dom";
import { Arrow } from "../components/Icons";
import { StoreLinks } from "../components/StoreLinks";
import { Showcase } from "../components/Showcase";
import { Plans } from "../components/Plans";
import { Mascot } from "../components/Mascot";
import { FilmSection } from "../components/FilmSection";
import { ROLES } from "../content";
import { GuideList } from "./Guide";

const pages = {
  "auto-dm": {
    label: "Upcoming feature", title: "Instagram AutoDM.",
    intro: "Automated Instagram replies are planned for CollabSkool. They’re not available yet and will launch later. You can already discuss campaign details in the app’s chat.",
    sections: [
      ["Available today", "Connect a professional Instagram account to share insights with brands. Use campaign chat to agree on deliverables and deadlines."],
      ["Planned for Instagram", "AutoDM would help creators respond to recurring questions. We haven’t announced a release date or pricing."],
    ],
  },
  pricing: {
    label: "Pricing", title: "What does it cost?",
    intro: "CollabSkool is free to download. Creators can compare the plans below and subscribe in the app.",
    sections: [
      ["App subscriptions", "Before subscribing, review the features, usage limits, price and billing period shown in the app."],
      ["Campaign budgets", "Brands set the terms for each brief. A paid campaign offers money for agreed work. Barter offers a product or service in exchange for content."],
    ],
  },
  careers: {
    label: "Careers", title: "Working with CollabSkool.",
    intro: "Looking for a role on the team or for a creative project? Here’s where to start.",
    sections: [
      ["Team enquiries", "Contact us to ask about current openings. Mention the kind of work you’re interested in and share a link to a public portfolio if you have one."],
      ["Campaign work", "For paid collaborations, barter campaigns or video projects, choose Influencer or Videographer when you sign up in the app. Review each brief before you apply."],
    ],
  },
  blog: {
    label: "Campaign guides", title: "Plan your next collab.",
    intro: "A practical starting point for the people writing the brief, creating the content and filming the shoot.",
    sections: [
      ["Pick a campaign that fits", "Start with your audience. Would they use this product? Check the format, deadline and offer. Choose a portfolio example with a similar tone, then explain your idea in one sentence."],
      ["Write a useful brand brief", "Describe who the campaign should reach and what you want them to do. Specify the format, number of edits, budget and delivery date. Agree on usage rights before production starts."],
      ["Prepare for a shoot", "Confirm the location, access, timing and shot list in chat. Agree on aspect ratio, audio and captions. Set a review date and confirm whether the brand needs raw footage or only the final edit."],
    ],
  },
};

export default function Explore({ page }: { page: keyof typeof pages }) {
  const featured = GUIDES[0];
  const { label, title, intro, sections } = pages[page];
  return (
    <>
      {page === "blog" ? (
        <section className="page-hero dark glow blog-mast">
          <div className="wrap">
            <div>
              <p className="launch-label"><span aria-hidden="true">✦</span> {label}</p>
              <h1 className="display page-title">{title}</h1>
              <p className="lead page-lead">{intro}</p>
              <FilmSection />
            </div>
            <Link className="blog-feature" to={`/blog/${featured.slug}`}>
              <GuideCover guide={featured} hero />
              <strong>{featured.title} <Arrow /></strong>
            </Link>
          </div>
        </section>
      ) : (
      <section className="page-hero dark glow info-stage">
        <div className="wrap">
          <p className="launch-label"><span aria-hidden="true">✦</span> {label}</p>
          <h1 className="display page-title">{title}</h1>
          <p className="lead page-lead">{intro}</p>
          {page === "auto-dm" && <Mascot pose="laptop" eager />}
          {page === "careers" ? <Link className="btn btn-accent" to="/contact">Contact the team <Arrow /></Link>
            : <StoreLinks placement={page} />}
        </div>
      </section>
      )}
      {page === "pricing" && <Plans />}
      {page === "blog" && (
        <section className="section dark blog-index">
          <div className="wrap">
            <h2 className="h2">Guides for creators and brands.</h2>
            <GuideList skip={featured.slug} />
          </div>
        </section>
      )}
      <section className="section role-benefits">
        <div className="wrap">
          <div className="perks guide-list">
            {(page === "blog" || page === "careers") && <Mascot pose="peek" />}
            {sections.map(([heading, body], i) => {
              const route = page === "blog" && ROLES[i];
              return <article className="perk reveal" key={heading}>
                <span className="label">0{i + 1}</span>
                <h2 className="h3">{heading}</h2>
                <p className="muted">{body}</p>
                {route && <Link className="jump-link" to={`/${route.key}`}>For {route.key} <Arrow /></Link>}
              </article>;
            })}
          </div>
          {page === "pricing" && <Link className="jump-link" to="/refund-policy" reloadDocument>Read the refund policy <Arrow /></Link>}
          {page === "pricing" && <br />}
          <Link className="jump-link" to="/contact">Ask a question <Arrow /></Link>
        </div>
      </section>
      <Showcase dark roles={["influencers", "brands", "videographers"]} title="Explore profiles." />
    </>
  );
}
