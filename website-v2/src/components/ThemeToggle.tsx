import { useEffect, useState } from "react";

export type Theme = "dark" | "light" | "lavender";
const KEY = "cs-theme-v2";
const labels = { lavender: "Soft Lavender", light: "Green Light", dark: "Green Dark" };
const cycle: Record<Theme, Theme> = { lavender: "light", light: "dark", dark: "lavender" };

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("lavender");
  useEffect(() => {
    const read = () => setTheme(document.documentElement.dataset.theme as Theme);
    read();
    window.addEventListener("cs-theme-change", read);
    return () => window.removeEventListener("cs-theme-change", read);
  }, []);
  return theme;
}

export function ThemeToggle() {
  const theme = useTheme();
  const next = cycle[theme];
  const change = () => {
    window.dispatchEvent(new CustomEvent("cs-select-theme", { detail: next }));
    const url = new URL(location.href);
    if (url.searchParams.has("theme")) {
      url.searchParams.delete("theme");
      history.replaceState(history.state, "", url);
    }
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
      aria-label={`${labels[theme]} · Switch to ${labels[next]} theme`}
      title={`${labels[theme]} · Switch to ${labels[next]} theme`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="theme-icon">
        {theme === "dark" ? (
          <circle cx="12" cy="12" r="8" fill="#d5c2ff" />
        ) : theme === "lavender" ? (
          // sun: shown in Lavender, switches to light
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
