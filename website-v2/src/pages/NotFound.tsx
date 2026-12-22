import { Link } from "react-router-dom";
import { Arrow } from "../components/Icons";
import { Mascot } from "../components/Mascot";
import { usePageTitle } from "./usePageTitle";

export default function NotFound() {
  usePageTitle("Page not found — CollabSkool");
  return (
    <section className="page-hero dark glow notfound">
      <div className="wrap mascot-row">
        <div>
        <p className="label">404</p>
        <h1 className="display page-title">This page took a day off.</h1>
        <Link to="/" className="btn btn-accent">
          Back to home <Arrow />
        </Link>
        </div>
        <Mascot pose="sleep" eager />
      </div>
    </section>
  );
}
