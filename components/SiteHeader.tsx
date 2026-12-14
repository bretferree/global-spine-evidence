import Link from "next/link";
import { SITE_NAME } from "@/content/site";
import { MainNav } from "./MainNav";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap">
        <p className="site-title">
          <Link href="/">{SITE_NAME}</Link>
        </p>
        <MainNav />
      </div>
    </header>
  );
}
