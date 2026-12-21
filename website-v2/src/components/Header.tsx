import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Logo } from "./Logo";
import { GetApp } from "./StoreLinks";
import { ThemeToggle } from "./ThemeToggle";

const NAV = ["Influencers", "Brands", "Videographers", "About", "Contact"];

export function Header() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); toggle.current?.focus(); }
    };
    const outside = (e: Event) => {
      if (e.target instanceof Element && !e.target.closest("header")) setOpen(false);
    };
    window.addEventListener("keydown", close);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  const links = NAV.map(name => (
    <NavLink key={name} to={`/${name.toLowerCase()}`} onClick={() => setOpen(false)}>{name}</NavLink>
  ));
  return (
    <header className="header dark">
      <div className="wrap header-row">
        <Link to="/" className="header-logo" aria-label="CollabSkool home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <nav className="header-nav" aria-label="Main">{links}</nav>
        <ThemeToggle />
        <GetApp />
        <button className="menu-btn" ref={toggle} aria-expanded={open} aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(v => !v)}>
          <span /><span />
        </button>
      </div>
      <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile" hidden={!open}>
        <div className="wrap">{links}</div>
      </nav>
    </header>
  );
}
