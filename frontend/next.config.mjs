/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // A production build can go to another folder (NEXT_DIST_DIR=.next-build) so it
  // never overwrites the .next folder of a running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The rules engine is shared with the backend (../shared/sim).
  experimental: { externalDir: true },
  eslint: {
    // Every source folder is linted, not only Next.js defaults (app, components, lib).
    dirs: ["app", "features", "lib", "phaser", "tests"],
  },
  // No rewrites: the browser calls the backend directly through NEXT_PUBLIC_API_URL
  // (see docs/integration-issues.md INT-10 and SK-04).
};

export default nextConfig;
