"use client";

import { FiMoon, FiSun } from "react-icons/fi";
import { useTheme } from "@/context/ThemeContext";

/** Light / dark switch in the top bar. The choice is saved in localStorage. */
const DarkLightToggle = () => {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Light mode" : "Dark mode"}
      className="relative flex h-9 w-16 items-center rounded-full border border-line bg-surface-2 px-1 transition"
    >
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white shadow transition-transform duration-300 ${
          isDark ? "translate-x-7" : "translate-x-0"
        }`}
      >
        {isDark ? <FiMoon size={14} /> : <FiSun size={14} />}
      </span>
    </button>
  );
};

export default DarkLightToggle;
