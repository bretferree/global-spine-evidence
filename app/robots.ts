import type { MetadataRoute } from "next";

// Which addresses and pages may be indexed is set by the X-Robots-Tag headers in next.config.ts
// and the admin pages' own robots metadata. Search engines only obey a noindex they are allowed
// to fetch, so robots.txt keeps them out of the internal API alone, on every address and at every
// stage, and never hides the admin pages or a paused (staging) site from them.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: "/api/" }] };
}
