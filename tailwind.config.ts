import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // deep computational void
        void: {
          950: "#04060c",
          900: "#070b14",
          800: "#0b111d",
          700: "#101a2b",
          600: "#17243a",
          500: "#1f3150",
        },
        // electric blue — the primary signal
        ion: {
          600: "#1f6bff",
          500: "#3b87ff",
          400: "#5aa2ff",
          300: "#8cc0ff",
        },
        // cyan — data / activation
        cyan: {
          600: "#0fb5d6",
          500: "#22d3ee",
          400: "#5ce4f5",
          300: "#9bf0fb",
        },
        // violet — abstraction / cognition
        plasma: {
          600: "#7c3aed",
          500: "#9b5cff",
          400: "#b98cff",
          300: "#d4bcff",
        },
        // light text on void
        ghost: {
          50: "#f2f6ff",
          100: "#e4ecfb",
          200: "#c4d2ec",
          300: "#9fb1d2",
          500: "#6b7c9c",
          700: "#42506b",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Sora"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
        zh: ['"Noto Sans SC"', "sans-serif"],
      },
      boxShadow: {
        ioncard: "inset 0 1px 0 rgba(140,192,255,0.08), 0 24px 60px -28px rgba(0,0,0,0.9)",
        glow: "0 0 40px -8px rgba(59,135,255,0.55)",
        glowcyan: "0 0 36px -8px rgba(34,211,238,0.5)",
      },
    },
  },
  plugins: [],
};

export default config;
