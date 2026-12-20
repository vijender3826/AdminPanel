import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Logo } from "./Logo";
import { PlayIcon } from "./Icons";
import { PLAY_STORE_URL } from "../content";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { to: "/influencers", label: "Influencers" },
  { to: "/brands", label: "Brands" },
  { to: "/videographers", label: "Videographers" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    // Pages without a dark hero (contact) need a solid header from the start, or the light text disappears.
    <header className={`header ${scrolled || pathname === "/contact" ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
      <div className="wrap header-row">
        <Link to="/" className="header-logo" aria-label="CollabSkool home">
          <Logo />
        </Link>
        <nav className="header-nav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="nav-link">
              {n.label}
            </NavLink>
          ))}
        </nav>
        <a className="btn btn-accent header-cta" href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
          <PlayIcon /> Get the app
        </a>
        <ThemeToggle />
        <button
          className="menu-btn"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
        </button>
      </div>
      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <div className="wrap">
          {NAV.map((n, i) => (
            <NavLink key={n.to} to={n.to} className="mobile-link">
              <span className="label">0{i + 1}</span> {n.label}
            </NavLink>
          ))}
          <a className="btn btn-accent" href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
            <PlayIcon /> Get the app
          </a>
        </div>
      </div>
    </header>
  );
}
