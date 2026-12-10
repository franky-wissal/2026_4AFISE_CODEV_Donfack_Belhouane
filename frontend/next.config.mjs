/** @type {import('next').NextConfig} */
import path from "node:path";

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: {
    // Every source folder is linted, not only Next.js defaults (app, components, lib).
    dirs: ["app", "components", "config", "features", "hooks", "lib", "phaser", "tests", "types"],
  },
  // `../shared/validation.ts` imports zod, but zod is installed here. Node's
  // resolution starts at `shared/` and would never reach frontend/node_modules,
  // so the alias is explicit instead of relying on a hoisted install.
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      zod: path.resolve(process.cwd(), "node_modules/zod"),
    };
    return config;
  },
  // No rewrites: the browser calls the backend directly through NEXT_PUBLIC_API_URL
  // (see docs/integration-issues.md INT-10 and SK-04).
};

export default nextConfig;
