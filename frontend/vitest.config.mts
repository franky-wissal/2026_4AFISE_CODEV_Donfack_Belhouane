import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["features/**", "lib/**", "phaser/world/**"],
      // Need a real canvas / WebGL (not available in jsdom): verified in the browser instead.
      exclude: [
        "**/index.ts",
        "features/game/components/GameCanvas.tsx",
        "features/game/components/GameViewport.tsx",
      ],
      reporter: ["text", "html"],
      // Issue #12: the suite fails below 80 % (npm test runs with coverage).
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
    },
  },
});
