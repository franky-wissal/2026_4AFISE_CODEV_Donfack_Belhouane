import type { Config } from "tailwindcss";

/**
 * Game UI tokens. Values mirror the pixel-art palette (phaser/art/palette.ts)
 * so the HUD and menus belong to the same world as the hotel.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#100c16",
        ink: "#1b1422",
        plum: "#3a3346",
        wine: {
          DEFAULT: "#6a1f33",
          light: "#8e2b3a",
          dark: "#3a1220",
          deep: "#250b15",
        },
        gold: {
          DEFAULT: "#d6ab52",
          light: "#f3d98d",
          dark: "#94702f",
        },
        cream: "#f3ead7",
        parchment: "#efe2c4",
        sepia: "#3a2a1e",
        teal: {
          DEFAULT: "#2e5752",
          light: "#3e6f68",
        },
        screen: {
          DEFAULT: "#79e3c9",
          dim: "#3f8f7f",
        },
      },
      fontFamily: {
        pixel: ["var(--font-pixel)", "ui-monospace", "monospace"],
        title: ["var(--font-title)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
