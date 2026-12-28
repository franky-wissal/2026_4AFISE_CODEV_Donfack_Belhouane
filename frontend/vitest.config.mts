import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@shared": fileURLToPath(new URL("../shared", import.meta.url)),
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
      // The rules engine lives in ../shared (also run by the backend) but is tested here.
      // With allowExternal, patterns are matched from outside this folder: hence the "**/".
      allowExternal: true,
      include: [
        "**/frontend/features/**",
        "**/frontend/lib/**",
        "**/frontend/phaser/world/**",
        "**/shared/sim/**",
      ],
      // Need a real canvas / WebGL (not available in jsdom): verified in the browser instead.
      exclude: [
        "**/index.ts",
        "**/shared/sim/autoplayer.ts", // test bot
        // One-line re-exports of shared/sim.
        "**/features/game/sim/**",
        "**/features/game/components/GameCanvas.tsx",
        "**/features/game/components/GameViewport.tsx",
      ],
      reporter: ["text", "html"],
      // Issue #12: the suite fails below 80 % (npm test runs with coverage).
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
    },
  },
});
