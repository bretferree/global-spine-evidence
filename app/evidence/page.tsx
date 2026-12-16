import type { Metadata } from "next";
import {
  ANNUAL_UPDATE_COMMITMENT_BODY,
  ANNUAL_UPDATE_COMMITMENT_TITLE,
  CORE_EVIDENCE_PILLARS,
  CORE_PILLARS_TITLE,
  EVIDENCE_INTRO,
  EVIDENCE_TITLE,
  KEY_CITATIONS,
  KEY_CITATIONS_TITLE,
} from "@/content/evidence";
import { EVIDENCE_TYPES } from "@/content/site";
import { listEvidence } from "@/lib/data";
import { formatDate, resultCountText } from "@/lib/format";
import { first, type RawParams } from "@/lib/search-params";
import type { EvidenceRow } from "@/lib/types";
import { Announcer } from "@/components/Announcer";

export const metadata: Metadata = { title: EVIDENCE_TITLE };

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
      <h1>{EVIDENCE_TITLE}</h1>
      <p>{EVIDENCE_INTRO}</p>

      <section className="callout" aria-labelledby="annual-commitment" data-testid="annual-commitment">
        <h2 id="annual-commitment" style={{ marginTop: 0 }}>
          {ANNUAL_UPDATE_COMMITMENT_TITLE}
        </h2>
        <p style={{ marginBottom: 0 }}>{ANNUAL_UPDATE_COMMITMENT_BODY}</p>
      </section>

      <section aria-labelledby="core-pillars" data-testid="core-pillars">
        <h2 id="core-pillars">{CORE_PILLARS_TITLE}</h2>
        <ol className="numbered">
          {CORE_EVIDENCE_PILLARS.map((pillar) => (
            <li key={pillar} className="mb-3">
              {pillar}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="key-citations" data-testid="featured-citations">
        <h2 id="key-citations">{KEY_CITATIONS_TITLE}</h2>
        <ul className="result-list">
          {KEY_CITATIONS.map((c) => (
            <li key={c.title} className="card" data-testid="featured-citation">
              <h3 style={{ marginTop: 0 }}>{c.title}</h3>
              {c.citation ? <p>{c.citation}</p> : null}
              <p style={{ marginBottom: 0 }}>{c.summary}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="library-browse">
        <h2 id="library-browse">Additional Studies and Guidelines</h2>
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

        <h3 id="evidence-results" tabIndex={-1}>
          {failed ? "The library could not be loaded" : resultCountText(shown.length)}
        </h3>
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
                <h4 style={{ margin: "0.25rem 0 0.5rem" }}>{item.title}</h4>
                <p style={{ marginBottom: "0.5rem" }}>{item.summary}</p>
                <p style={{ marginBottom: 0 }}>
                  Source:{" "}
                  {item.source_url ? (
                    <a href={item.source_url} target="_blank" rel="noopener noreferrer">
                      {item.source}<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    item.source
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Announcer message={failed ? "" : resultCountText(shown.length)} />
    </>
  );
}
