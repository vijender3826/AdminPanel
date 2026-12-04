import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        brand: "linear-gradient(135deg, var(--accent-strong), var(--accent-2))",
      },
      animation: { wave: "wave 1.5s linear infinite" },
      colors: {
        // theme palette (see src/app/globals.css)
        app: "var(--app-bg)",
        surface: {
          DEFAULT: "var(--surface)",
          2: "var(--surface-2)",
          3: "var(--surface-3)",
        },
        line: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },
        content: "var(--text)",
        muted: "var(--text-muted)",
        soft: "var(--text-soft)",
        accent: {
          DEFAULT: "var(--accent)",
          strong: "var(--accent-strong)",
          soft: "var(--accent-soft)",
          2: "var(--accent-2)",
        },
        sidebar: {
          DEFAULT: "var(--sidebar-bg)",
          2: "var(--sidebar-bg-2)",
          text: "var(--sidebar-text)",
          active: "var(--sidebar-active)",
        },

        // legacy template tokens (mapped onto the palette)
        whiteBg: "var(--white-bg)",
        iconBlack: "var(--black-icon)",
        infobg: "var(--light-white-bg)",
        info: "var(--light-white-color)",
        primary: "var(--primary-color)",
        secondary: "var(--secondary-color)",
        foreground: "var(--foreground)",
        background: "var(--background)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        pop: "var(--shadow-pop)",
      },
      keyframes: {
        wave: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
