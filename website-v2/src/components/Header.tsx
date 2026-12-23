import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Logo } from "./Logo";
import { GetApp } from "./StoreLinks";
import { ThemeToggle } from "./ThemeToggle";

const NAV = ["Influencers", "Brands", "Videographers", "Contact"];
const MORE = [
  ["About", "/about"], ["Campaign guides", "/blog"], ["Pricing", "/pricing"],
  ["AutoDM · Coming soon", "/auto-dm"], ["Download", "/download"],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const moreToggle = useRef<HTMLButtonElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  useEffect(() => { setOpen(false); setMore(false); }, [pathname]);
  useEffect(() => {
    if (!open && !more) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        (more ? moreToggle : toggle).current?.focus();
        setOpen(false);
        setMore(false);
      }
    };
    const outside = (e: Event) => {
      if (!(e.target instanceof Element)) return;
      if (!e.target.closest("header")) setOpen(false);
      if (!e.target.closest(".nav-more")) setMore(false);
    };
    window.addEventListener("keydown", close);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open, more]);

  const links = NAV.map(name => (
    <NavLink key={name} to={`/${name.toLowerCase()}`} onClick={() => setOpen(false)}>{name}</NavLink>
  ));
  const extra = MORE.map(([name, path]) => (
    <NavLink key={path} to={path} onClick={() => { setOpen(false); setMore(false); }}>{name}</NavLink>
  ));
  return (
    <header className="header dark">
      <div className="wrap header-row">
        <Link to="/" className="header-logo" aria-label="CollabSkool home" onClick={() => setOpen(false)}>
          <Logo compactOnMobile />
        </Link>
        <nav className="header-nav" aria-label="Main">
          {links}
          <div className="nav-more">
            <button ref={moreToggle} aria-expanded={more} aria-controls="more-pages" onClick={() => setMore(v => !v)}>
              More <span aria-hidden="true">⌄</span>
            </button>
            <div id="more-pages" hidden={!more}>{extra}</div>
          </div>
        </nav>
        <ThemeToggle />
        <GetApp />
        <button className="menu-btn" ref={toggle} aria-expanded={open} aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(v => !v)}>
          <span /><span />
        </button>
      </div>
      <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile" hidden={!open}>
        <div className="wrap">{links}{extra}</div>
      </nav>
    </header>
  );
}
