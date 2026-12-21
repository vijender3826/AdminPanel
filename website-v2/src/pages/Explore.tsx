import { Link } from "react-router-dom";
import { Arrow } from "../components/Icons";
import { StoreLinks } from "../components/StoreLinks";
import { Showcase } from "../components/Showcase";
import { FilmSection } from "../components/FilmSection";
import { ROLES } from "../content";
import { usePageTitle } from "./usePageTitle";

const pages = {
  "auto-dm": {
    label: "Coming soon", title: "Instagram AutoDM.",
    intro: "Automated Instagram replies are planned for CollabSkool. They’re not available yet. You can already discuss campaign details in the app’s chat.",
    sections: [
      ["Available today", "Connect a professional Instagram account to share insights with brands. Use campaign chat to agree on deliverables and deadlines."],
      ["Planned for Instagram", "AutoDM would help creators respond to recurring questions. We haven’t announced a release date or pricing."],
    ],
  },
  pricing: {
    label: "Pricing", title: "What does it cost?",
    intro: "CollabSkool is free to download. Some features require a paid plan. Open the app to check the current price and features for your role.",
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
  download: {
    label: "Android & iPhone", title: "Get CollabSkool.",
    intro: "Choose your store, install the app and pick your role when you sign up. Each mobile number is linked to one role.",
    sections: ROLES.map(r => [r.name, r.intro]).concat([["User", "Browse creators and book personalised shoutouts."]]),
  },
};

export default function Explore({ page }: { page: keyof typeof pages }) {
  const { label, title, intro, sections } = pages[page];
  usePageTitle(`${title} — CollabSkool`);
  return (
    <>
      <section className="page-hero dark glow info-stage">
        <div className="wrap">
          <p className="launch-label"><span aria-hidden="true">✦</span> {label}</p>
          <h1 className="display page-title">{title}</h1>
          <p className="lead page-lead">{intro}</p>
          {page === "careers" ? <Link className="btn btn-accent" to="/contact">Contact the team <Arrow /></Link>
            : page === "blog" ? <FilmSection /> : <StoreLinks placement={page} scan={page === "download"} />}
        </div>
      </section>
      <section className="section role-benefits">
        <div className="wrap">
          <div className="perks guide-list">
            {sections.map(([heading, body], i) => {
              const route = (page === "blog" || page === "download") && ROLES[i];
              return <article className="perk reveal" key={heading}>
                <span className="label">0{i + 1}</span>
                <h2 className="h3">{heading}</h2>
                <p className="muted">{body}</p>
                {route && <Link className="jump-link" to={`/${route.key}`}>For {route.key} <Arrow /></Link>}
              </article>;
            })}
          </div>
          {page === "pricing" && <Link className="jump-link" to="/refund-policy.html" reloadDocument>Read the refund policy <Arrow /></Link>}
          {page === "pricing" && <br />}
          <Link className="jump-link" to="/contact">Ask a question <Arrow /></Link>
        </div>
      </section>
      <Showcase dark roles={["influencers", "brands", "videographers"]} title="Explore profiles." />
    </>
  );
}
