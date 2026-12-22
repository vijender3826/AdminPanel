import { Link } from "react-router-dom";
import { Arrow } from "../components/Icons";
import { DownloadArt } from "../components/DownloadArt";
import { Mascot } from "../components/Mascot";
import { Showcase } from "../components/Showcase";
import { StoreLinks } from "../components/StoreLinks";
import { ROLES } from "../content";
import { usePageTitle } from "./usePageTitle";

const steps = [
  ["Install the app", "Scan a code with your phone or open your app store. The download is free."],
  ["Verify your mobile", "Enter your number and the OTP we send by SMS."],
  ["Choose your role", "Each mobile number is linked to one role, so pick the one that fits your work."],
];

export default function Download() {
  usePageTitle("Get CollabSkool — Android and iPhone");
  return (
    <>
      <section className="page-hero dark glow info-stage dl-hero">
        <div className="wrap dl-grid">
          <div className="dl-copy">
            <p className="launch-label"><span aria-hidden="true">✦</span> Android & iPhone</p>
            <h1 className="display page-title">Your next collab starts here.</h1>
            <p className="lead page-lead">Install CollabSkool to find campaigns, hire creators or book a shoutout from your phone.</p>
            <div className="dl-stores">
              <StoreLinks placement="download" scan />
              <p className="dl-note" aria-hidden="true">
                <svg className="doodle" viewBox="0 0 90 60"><path pathLength="1" d="M86 12C58 2 26 12 12 44" /><path pathLength="1" d="M4 28 11 46 29 38" /></svg>
                <span className="note">Scan me!</span>
              </p>
            </div>
          </div>
          <div className="dl-scene">
            <DownloadArt />
            <Mascot pose="point" eager />
          </div>
        </div>
      </section>

      <section className="section dark process">
        <div className="wrap">
          <div className="section-head reveal"><h2 className="h2">Set up in three steps.</h2></div>
          <ol className="steps">
            {steps.map(([title, text], i) => (
              <li className="step reveal" key={title}>
                <span className="step-num" aria-hidden="true">{i + 1}</span>
                <h3 className="h3">{title}</h3>
                <p className="muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section role-benefits">
        <div className="wrap">
          <div className="section-head reveal"><h2 className="h2">Which role is yours?</h2></div>
          <div className="perks guide-list">
            {ROLES.map(role => (
              <article className="perk reveal" key={role.key}>
                <h3 className="h3">{role.name}</h3>
                <p className="muted">{role.intro}</p>
                <Link className="jump-link" to={`/${role.key}`}>For {role.key} <Arrow /></Link>
              </article>
            ))}
            <article className="perk reveal">
              <h3 className="h3">User</h3>
              <p className="muted">Browse creators and book personalised shoutouts.</p>
            </article>
          </div>
          <Link className="jump-link" to="/contact">Ask a question <Arrow /></Link>
        </div>
      </section>
      <Showcase dark roles={["influencers", "brands", "videographers"]} title="Explore profiles." />
    </>
  );
}
