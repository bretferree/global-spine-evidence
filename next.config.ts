import type { NextConfig } from "next";

// Staging must not be indexed. Only NEXT_PUBLIC_SITE_STAGE=production lifts the block, and then
// only on the site's own address: the Vercel addresses (*.vercel.app, previews) stay out of search
// engines, so the same pages are never listed twice.
const isProduction = process.env.NEXT_PUBLIC_SITE_STAGE === "production";
const SITE_HOST = (process.env.SITE_HOST || "globalspineevidence.org").toLowerCase();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow" };

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Phase 2 (December 2026): the nomination page is gone; every surgeon on the site comes from
  // public CMS Medicare data. Old links to it open the homepage.
  async redirects() {
    return [{ source: "/nominate", destination: "/", permanent: true }];
  },
  async headers() {
    if (!isProduction) {
      return [{ source: "/:path*", headers: [...securityHeaders, noindex] }];
    }
    const siteHostPattern = SITE_HOST.replace(/\./g, "\\.");
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/admin",
        has: [{ type: "host", value: siteHostPattern }],
        headers: [noindex],
      },
      {
        source: "/admin/:path*",
        has: [{ type: "host", value: siteHostPattern }],
        headers: [noindex],
      },
      {
        source: "/:path*",
        missing: [{ type: "host", value: siteHostPattern }],
        headers: [noindex],
      },
    ];
  },
};

export default nextConfig;
