/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: {
    // Every source folder is linted, not only Next.js defaults (app, components, lib).
    dirs: ["app", "components", "config", "features", "hooks", "lib", "phaser", "tests", "types"],
  },
  // No rewrites: the browser calls the backend directly through NEXT_PUBLIC_API_URL
  // (see docs/integration-issues.md INT-10 and SK-04).
};

export default nextConfig;
