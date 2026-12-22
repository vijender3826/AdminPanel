import { useEffect, useState } from "react";

export type Theme = "dark" | "light";
const KEY = "cs-theme-v2";

function current(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/** Sun/moon switch. index.html sets data-theme before first paint, so there is no flash. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => (typeof document === "undefined" ? "light" : current()));

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f4fbf8" : "#061412");
  }, [theme]);

  const next: Theme = theme === "dark" ? "light" : "dark";
  const change = () => {
    setTheme(next);
    try {
      localStorage.setItem(KEY, next); // only a real choice is remembered, not the default
    } catch {
      /* private mode: theme just won't be remembered */
    }
  };
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={change}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="theme-icon">
        {theme === "dark" ? (
          // sun: shown in dark mode, switches to light
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </g>
        ) : (
          // moon: shown in light mode, switches to dark
          <path d="M20.5 14.6A8.5 8.5 0 019.4 3.5a8.5 8.5 0 1011.1 11.1z" fill="currentColor" />
        )}
      </svg>
    </button>
  );
}
