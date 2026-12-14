import Link from "next/link";
import { Announcer } from "@/components/Announcer";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import { PAGE_SIZE, PROCEDURE_OPTIONS, SUPPRESSED_EXPLANATION, type ProcedureKey } from "@/content/site";
import { searchTab3 } from "@/lib/data";
import { resultCountText } from "@/lib/format";
import { homeHref } from "@/lib/search-params";
import type { Tab3Row } from "@/lib/types";
import { nextRadius, parseZip5 } from "@/lib/zip";
import { RadiusField, ZipField } from "./Fields";
import { Pager } from "./Pager";
import { Tab3Card } from "./SurgeonCards";

export interface ProcedureTabProps {
  submitted: boolean;
  zip: string;
  radius: number;
  procedure: ProcedureKey;
  page: number;
}

export async function ProcedureTab({ submitted, zip, radius, procedure, page }: ProcedureTabProps) {
  const zip5 = parseZip5(zip);
  const zipError = submitted && !zip5 ? "Enter a 5 digit ZIP code, for example 45202." : undefined;
  const procedureLabel = PROCEDURE_OPTIONS.find((p) => p.key === procedure)?.label ?? "";

  let rows: Tab3Row[] = [];
  let failed = false;
  if (submitted && zip5) {
    try {
      rows = await searchTab3({ zip5, radius, procedure, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
    } catch {
      failed = true;
    }
  }
  const total = rows[0]?.total_matching_count ?? 0;
  const params = { zip: zip5 ?? zip, radius, procedure };
  const next = nextRadius(radius);
  const showResults = submitted && zip5 && !failed;
  const message = zipError
    ? zipError
    : failed
      ? "The search is not available right now."
      : showResults
        ? `${resultCountText(total)} within ${radius} miles of ${zip5}.`
        : "";

  return (
    <>
      <form method="get" action="/" role="search" aria-label="Find the highest-volume surgeons by procedure" noValidate>
        <input type="hidden" name="tab" value="procedure" />
        <ZipField value={zip} error={zipError} />
        <RadiusField value={radius} />
        <div className="field">
          <label htmlFor="procedure">Procedure</label>
          <select id="procedure" name="procedure" className="select" defaultValue={procedure}>
            {PROCEDURE_OPTIONS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn">
          Find surgeons
        </button>
      </form>

      {zipError ? (
        <p className="error-box" role="alert" tabIndex={-1} id="results-heading" style={{ marginTop: "1.5rem" }}>
          {zipError}
        </p>
      ) : null}

      {failed ? (
        <p className="error-box" role="alert" style={{ marginTop: "1.5rem" }}>
          The surgeon list could not be reached. Please try again in a moment.
        </p>
      ) : null}

      {showResults ? (
        <section aria-labelledby="results-heading" style={{ marginTop: "2rem" }} data-testid="tab3-results">
          <h2 id="results-heading" tabIndex={-1} style={{ marginTop: 0 }}>
            {total === 0
              ? `No surgeons found within ${radius} miles of ${zip5}`
              : `${resultCountText(total)} within ${radius} miles of ${zip5}`}
          </h2>
          <p>
            Procedure: <strong>{procedureLabel}</strong>. Surgeons with the highest counts come first.
          </p>
          {total === 0 ? (
            <div className="card" style={{ marginBottom: "1rem" }}>
              <p>No surgeons with published counts for this procedure are within {radius} miles of ZIP code {zip5}.</p>
              {next ? (
                <Link className="btn no-print" href={homeHref("procedure", { ...params, radius: next })} data-testid="expand-radius">
                  Search again within {next} miles
                </Link>
              ) : (
                <p>This is the largest distance. Try a different ZIP code or procedure.</p>
              )}
            </div>
          ) : (
            <>
              <p className="print-only">
                Printed from Global Spine Evidence. ZIP code {zip5}, within {radius} miles, {procedureLabel}.
              </p>
              <PrintButton />
              {rows.some((r) => r.overall_ratio === null || r.procedure_volume === null) ? (
                <p className="note" style={{ marginTop: "1rem" }}>
                  {SUPPRESSED_EXPLANATION}
                </p>
              ) : null}
              <ul className="result-list" style={{ marginTop: "1.5rem" }}>
                {rows.map((r) => (
                  <Tab3Card key={r.npi} row={r} />
                ))}
              </ul>
              <Pager tab="procedure" params={params} page={page} total={total} />
            </>
          )}
        </section>
      ) : null}

      <Announcer message={message} focusId={submitted ? "results-heading" : undefined} />
      <HowToRead />
    </>
  );
}
