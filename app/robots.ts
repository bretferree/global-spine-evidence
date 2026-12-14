import type { MetadataRoute } from "next";

// Staging is not indexed. Only NEXT_PUBLIC_SITE_STAGE=production lifts the block.
export default function robots(): MetadataRoute.Robots {
  if (process.env.NEXT_PUBLIC_SITE_STAGE === "production") {
    return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }] };
  }
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
