import type { Config } from "tailwindcss";

/**
 * Tailwind reads the design tokens declared in app/globals.css. Components use
 * semantic names (canvas, surface, ink, night, brass...), never raw palette
 * values, so the whole hotel can be re-themed from one place.
 */
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
    "./config/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./phaser/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--color-canvas) / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(var(--color-surface) / <alpha-value>)",
          muted: "rgb(var(--color-surface-muted) / <alpha-value>)",
        },
        line: "rgb(var(--color-line) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--color-ink) / <alpha-value>)",
          muted: "rgb(var(--color-ink-muted) / <alpha-value>)",
          subtle: "rgb(var(--color-ink-subtle) / <alpha-value>)",
        },
        night: {
          DEFAULT: "rgb(var(--color-night) / <alpha-value>)",
          soft: "rgb(var(--color-night-soft) / <alpha-value>)",
          line: "rgb(var(--color-night-line) / <alpha-value>)",
        },
        brass: {
          DEFAULT: "rgb(var(--color-brass) / <alpha-value>)",
          soft: "rgb(var(--color-brass-soft) / <alpha-value>)",
          strong: "rgb(var(--color-brass-strong) / <alpha-value>)",
        },
        success: "rgb(var(--color-success) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
        danger: "rgb(var(--color-danger) / <alpha-value>)",
        info: "rgb(var(--color-info) / <alpha-value>)",
      },
      fontFamily: {
        display: ['"Iowan Old Style"', '"Palatino Linotype"', "Palatino", "Georgia", "serif"],
      },
      spacing: {
        sidebar: "17rem",
      },
      borderRadius: {
        card: "0.75rem",
      },
      boxShadow: {
        card: "0 1px 2px rgb(16 24 40 / 0.04), 0 1px 3px rgb(16 24 40 / 0.06)",
        raised: "0 8px 24px rgb(16 24 40 / 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
