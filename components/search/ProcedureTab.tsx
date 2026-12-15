import Link from "next/link";
import { redirect } from "next/navigation";
import { Announcer } from "@/components/Announcer";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import { CONTACT_CAVEAT, NOT_PUBLISHED_EXPLANATION, PAGE_SIZE, PROCEDURE_OPTIONS, type ProcedureKey } from "@/content/site";
import { getRegionYears, searchTab3, zipIsKnown } from "@/lib/data";
import { resultCountText } from "@/lib/format";
import { homeHref } from "@/lib/search-params";
import type { RegionYears, Tab3Row } from "@/lib/types";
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

  const params = { zip: zip5 ?? zip, radius, procedure };
  const region: "lumbar" | "cervical" = procedure === "lumbar_decomp" || procedure === "lumbar_fusion" ? "lumbar" : "cervical";
  let rows: Tab3Row[] = [];
  let failed = false;
  let lastPage: number | null = null;
  let unknownZip = false;
  let years: Map<string, RegionYears> | null = null;
  if (submitted && zip5) {
    try {
      rows = await searchTab3({ zip5, radius, procedure, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
      if (rows.length === 0 && page > 1) {
        // A page past the end: find out how many results there are.
        const firstRow = await searchTab3({ zip5, radius, procedure, limit: 1, offset: 0 });
        const count = firstRow[0]?.total_matching_count ?? 0;
        if (count > 0) lastPage = Math.ceil(count / PAGE_SIZE);
      }
    } catch {
      failed = true;
    }
    if (!failed && rows.length === 0 && lastPage === null) unknownZip = (await zipIsKnown(zip5)) === false;
    if (!failed && rows.length > 0) years = await getRegionYears(rows.map((r) => r.npi), region);
  }
  if (lastPage !== null) redirect(homeHref("procedure", { ...params, page: lastPage > 1 ? lastPage : undefined }));

  const total = rows[0]?.total_matching_count ?? 0;
  const next = nextRadius(radius);
  const showResults = submitted && zip5 && !failed;
  const firstShown = (page - 1) * PAGE_SIZE + 1;
  const lastShown = firstShown + rows.length - 1;
  const message = zipError
    ? zipError
    : failed
      ? "The search is not available right now."
      : showResults
        ? unknownZip
          ? `ZIP code ${zip5} is not in our list of ZIP codes.`
          : `${resultCountText(total)} within ${radius} miles of ${zip5}.`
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
            {unknownZip
              ? `ZIP code ${zip5} was not found`
              : total === 0
                ? `No surgeons found within ${radius} miles of ${zip5}`
                : `${resultCountText(total)} within ${radius} miles of ${zip5}`}
          </h2>
          <p>
            Procedure: <strong>{procedureLabel}</strong>. Surgeons with the highest counts come first.
          </p>
          {unknownZip ? (
            <div className="card" style={{ marginBottom: "1rem" }} data-testid="unknown-zip">
              <p style={{ marginBottom: 0 }}>
                ZIP code {zip5} is not in our list of ZIP codes, so the distance to each surgeon can&apos;t be measured from it. Please check the number, or try a nearby ZIP code.
              </p>
            </div>
          ) : total === 0 ? (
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
                {total > rows.length ? ` This printout shows results ${firstShown} to ${lastShown} of ${total}.` : ""}
              </p>
              <PrintButton />
              {rows.some((r) => r.overall_ratio === null || r.procedure_volume === null) ? (
                <p className="note" style={{ marginTop: "1rem" }}>
                  {NOT_PUBLISHED_EXPLANATION}
                </p>
              ) : null}
              <p className="hint" style={{ marginTop: "1rem" }}>
                {CONTACT_CAVEAT}
              </p>
              <ul className="result-list" style={{ marginTop: "1.5rem" }}>
                {rows.map((r) => (
                  <Tab3Card key={r.npi} row={r} years={years?.get(r.npi)} />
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
