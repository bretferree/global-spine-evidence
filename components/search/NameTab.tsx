import Link from "next/link";
import { SurgeonCombobox } from "@/components/SurgeonCombobox";
import { Announcer } from "@/components/Announcer";
import { HowToRead } from "@/components/HowToRead";
import { searchAutocomplete } from "@/lib/data";
import { resultCountText } from "@/lib/format";
import type { AutocompleteRow } from "@/lib/types";

export async function NameTab({ query }: { query: string }) {
  const q = query.trim();
  let rows: AutocompleteRow[] = [];
  let failed = false;
  if (q.length >= 2) {
    try {
      rows = await searchAutocomplete(q, 25);
    } catch {
      failed = true;
    }
  }
  const searched = q.length > 0;
  return (
    <>
      <form method="get" action="/" role="search" aria-label="Look up a surgeon by name">
        <input type="hidden" name="tab" value="name" />
        <SurgeonCombobox initialQuery={query} />
        <button type="submit" className="btn">
          Search by name
        </button>
      </form>

      {searched ? (
        <section aria-labelledby="results-heading" style={{ marginTop: "1.5rem" }}>
          <h2 id="results-heading" tabIndex={-1} style={{ marginTop: 0 }}>
            {q.length < 2 ? "Type a little more" : failed ? "Search is not available" : `Surgeons matching “${q}”`}
          </h2>
          {q.length < 2 ? <p>Enter at least two letters of a name.</p> : null}
          {failed ? (
            <p className="error-box" role="alert">
              The surgeon list could not be reached. Please try again in a moment.
            </p>
          ) : null}
          {q.length >= 2 && !failed ? (
            rows.length === 0 ? (
              <p>No surgeons matched. Check the spelling, or try just the last name.</p>
            ) : (
              <ul className="result-list">
                {rows.map((r) => (
                  <li key={r.npi} className="card" data-testid="name-result">
                    <h3 style={{ margin: 0 }}>
                      <Link className="card-name-link" href={`/surgeon/${r.npi}`}>
                        {r.full_name}
                      </Link>
                    </h3>
                    <p style={{ margin: "0.25rem 0 0" }}>
                      {[[r.city, r.state_code].filter(Boolean).join(", "), r.primary_specialty ?? r.cms_specialty]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </li>
                ))}
              </ul>
            )
          ) : null}
          <Announcer
            message={failed ? "The search is not available right now." : q.length < 2 ? "Enter at least two letters." : resultCountText(rows.length)}
            focusId="results-heading"
          />
        </section>
      ) : null}

      <HowToRead collapsible />
    </>
  );
}
