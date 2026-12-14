import Link from "next/link";
import { PAGE_SIZE, type TabKey } from "@/content/site";
import { homeHref } from "@/lib/search-params";

export function Pager({
  tab,
  params,
  page,
  total,
}: {
  tab: TabKey;
  params: Record<string, string | number | boolean | undefined>;
  page: number;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Result pages" className="no-print" style={{ margin: "1.5rem 0" }}>
      <p>
        Page {page} of {pages}
      </p>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        {page > 1 ? (
          <Link className="btn btn-secondary" href={homeHref(tab, { ...params, page: page - 1 })}>
            Previous page
          </Link>
        ) : null}
        {page < pages ? (
          <Link className="btn" href={homeHref(tab, { ...params, page: page + 1 })}>
            Next page
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
