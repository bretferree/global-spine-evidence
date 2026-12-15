import Link from "next/link";
import { DATA_SOURCE_NAME, SITE_NAME } from "@/content/site";
import { getDataCoverage, yearsText } from "@/lib/data";

export async function SiteFooter() {
  const coverage = await getDataCoverage();
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          <Link href="/disclaimer">Medical Disclaimer</Link>
        </p>
        <p>
          Data: {DATA_SOURCE_NAME}, {yearsText(coverage)}
        </p>
        <p>
          {`\u00a9 ${year} ${SITE_NAME}. Free for patients and families. For education only, not medical advice.`}
        </p>
      </div>
    </footer>
  );
}
