import type { Metadata } from "next";
import { EVIDENCE_TYPES } from "@/content/site";
import { listEvidence } from "@/lib/data";
import { formatDate, noDashes, resultCountText } from "@/lib/format";
import { first, type RawParams } from "@/lib/search-params";
import type { EvidenceRow } from "@/lib/types";
import { Announcer } from "@/components/Announcer";

export const metadata: Metadata = { title: "Global Evidence Library" };

export default async function EvidencePage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const sp = await searchParams;
  const type = EVIDENCE_TYPES.find((t) => t.key === first(sp.type))?.key ?? "";
  let items: EvidenceRow[] = [];
  let failed = false;
  try {
    items = await listEvidence();
  } catch {
    failed = true;
  }
  const shown = type ? items.filter((i) => i.item_type === type) : items;
  const labelOf = (key: string) => EVIDENCE_TYPES.find((t) => t.key === key)?.label ?? "Other";

  return (
    <>
      <h1>Global Evidence Library</h1>
      <p>Studies, guidelines and reviews about spine surgery, with a short plain-English summary of each. Newest first.</p>

      <form method="get" action="/evidence" role="search" aria-label="Filter the library by type">
        <div className="field">
          <label htmlFor="type">Type</label>
          <select id="type" name="type" className="select" defaultValue={type} style={{ maxWidth: "18rem" }}>
            <option value="">All types</option>
            {EVIDENCE_TYPES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn">
          Show items
        </button>
      </form>

      <h2 id="evidence-results" tabIndex={-1}>
        {failed ? "The library could not be loaded" : resultCountText(shown.length)}
      </h2>
      {failed ? (
        <p className="error-box" role="alert">
          Please try again in a moment.
        </p>
      ) : shown.length === 0 ? (
        <div className="card" data-testid="evidence-empty">
          <p style={{ marginBottom: 0 }}>
            {items.length === 0 ? "Items are being added. Please check back soon." : "No items of this type yet. Choose All types to see everything."}
          </p>
        </div>
      ) : (
        <ul className="result-list">
          {shown.map((item) => (
            <li key={item.id} className="card" data-testid="evidence-item">
              <p style={{ margin: 0, fontWeight: 700 }}>
                {labelOf(item.item_type)}, <time dateTime={item.published_on}>{formatDate(item.published_on)}</time>
              </p>
              <h3 style={{ margin: "0.25rem 0 0.5rem" }}>{noDashes(item.title)}</h3>
              <p style={{ marginBottom: "0.5rem" }}>{noDashes(item.summary)}</p>
              <p style={{ marginBottom: 0 }}>
                Source:{" "}
                {item.source_url ? (
                  <a href={item.source_url} target="_blank" rel="noopener noreferrer">
                    {noDashes(item.source)}<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  noDashes(item.source)
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
      <Announcer message={failed ? "" : resultCountText(shown.length)} />
    </>
  );
}
