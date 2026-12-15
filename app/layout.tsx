import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_NAME } from "@/content/site";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RouteFocus } from "@/components/RouteFocus";

// Pages read live data on each request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: free spine surgery education`, template: `%s | ${SITE_NAME}` },
  description:
    "A free public-interest site by Bret Ferree, MD, to help patients and families make informed, evidence-based decisions before spine surgery, using official public CMS Medicare data.",
  robots:
    process.env.NEXT_PUBLIC_SITE_STAGE === "production"
      ? { index: true, follow: true }
      : { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="wrap pt-6 outline-none">
          {children}
        </main>
        <SiteFooter />
        <RouteFocus />
      </body>
    </html>
  );
}
