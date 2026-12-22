import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { Arrow } from "./Icons";
import { APP_STORE_URL, CONTACT_EMAIL, INSTAGRAM_URL, PLAY_STORE_URL } from "../content";

export function Footer() {
  return (
    <footer className="footer dark">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <Logo />
            <p className="muted footer-tag">Influencer marketing and brand collabs in India.</p>
          </div>
          <a className="footer-mail h3" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL} <Arrow />
          </a>
        </div>
        <hr className="rule" />
        <div className="footer-cols">
          <div>
            <p className="label muted">For</p>
            <Link to="/influencers">Influencers</Link>
            <Link to="/brands">Brands</Link>
            <Link to="/videographers">Videographers</Link>
            <Link to="/download">Download the app</Link>
            <Link to="/pricing">Pricing</Link>
            <Link to="/auto-dm">AutoDM · Coming soon</Link>
          </div>
          <div>
            <p className="label muted">Company</p>
            <Link to="/about">About</Link>
            <Link to="/blog">Campaign guides</Link>
            <Link to="/careers">Careers</Link>
            <Link to="/contact">Contact</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
            <a href={PLAY_STORE_URL} target="_blank" rel="noreferrer">Google Play</a>
            <a href={APP_STORE_URL} target="_blank" rel="noreferrer">App Store</a>
          </div>
          <div>
            <p className="label muted">Legal</p>
            <a href="/privacy-policy">Privacy policy</a>
            <a href="/terms-and-conditions">Terms and conditions</a>
            <a href="/refund-policy">Refund policy</a>
            <a href="/child-safety-standards">Child safety</a>
          </div>
          <div>
            <p className="label muted">Your data</p>
            <a href="/delete-account">Delete your account</a>
            <a href="/data-deletion">Instagram data deletion</a>
          </div>
        </div>
        <hr className="rule" />
        <div className="footer-bottom label muted">
          <span>© {new Date().getFullYear()} Collabskool Private Limited</span>
          <span>Made in India</span>
        </div>
      </div>
    </footer>
  );
}
