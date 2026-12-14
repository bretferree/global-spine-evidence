import Link from "next/link";
import { Announcer } from "@/components/Announcer";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import {
  DECOMP_FOCUSED_EXPLANATION,
  DECOMP_FOCUSED_LABEL,
  PAGE_SIZE,
  SUPPRESSED_EXPLANATION,
  numericGroupHeading,
} from "@/content/site";
import { searchTab2 } from "@/lib/data";
import { resultCountText } from "@/lib/format";
import { homeHref } from "@/lib/search-params";
import type { Tab2Row } from "@/lib/types";
import { nextRadius, parseZip5 } from "@/lib/zip";
import { RadiusField, ZipField } from "./Fields";
import { Pager } from "./Pager";
import { Tab2Card } from "./SurgeonCards";

export interface ZipTabProps {
  submitted: boolean;
  zip: string;
  radius: number;
  region: "lumbar" | "cervical";
  numericOnly: boolean;
  page: number;
}

export async function ZipTab({ submitted, zip, radius, region, numericOnly, page }: ZipTabProps) {
  const zip5 = parseZip5(zip);
  const zipError = submitted && !zip5 ? "Enter a 5 digit ZIP code, for example 45202." : undefined;

  let rows: Tab2Row[] = [];
  let failed = false;
  if (submitted && zip5) {
    try {
      rows = await searchTab2({ zip5, radius, region, numericOnly, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
    } catch {
      failed = true;
    }
  }

  const total = rows[0]?.total_matching_count ?? 0;
  const focused = rows.filter((r) => r.result_group === "decompression_focused");
  const numeric = rows.filter((r) => r.result_group === "numeric_ratio");
  const regionWord = region === "lumbar" ? "lumbar" : "cervical";
  const params = { zip: zip5 ?? zip, radius, region, numeric: numericOnly, page: undefined };
  const next = nextRadius(radius);
  const showResults = submitted && zip5 && !failed;
  const hasSuppressed = rows.some((r) => r.fusion_volume === null || r.decomp_volume === null);

  const message = zipError
    ? zipError
    : failed
      ? "The search is not available right now."
      : showResults
        ? `${resultCountText(total)} within ${radius} miles of ${zip5}.`
        : "";

  return (
    <>
      <form method="get" action="/" role="search" aria-label="Find motion-preserving surgeons near you" noValidate>
        <input type="hidden" name="tab" value="zip" />
        <ZipField value={zip} error={zipError} />
        <RadiusField value={radius} />
        <div className="field">
          <label htmlFor="region">Spine region</label>
          <select id="region" name="region" className="select" defaultValue={region} style={{ maxWidth: "14rem" }}>
            <option value="lumbar">Lumbar (low back)</option>
            <option value="cervical">Cervical (neck)</option>
          </select>
        </div>
        <div className="field check">
          <input id="numeric" name="numeric" type="checkbox" value="1" defaultChecked={numericOnly} />
          <label htmlFor="numeric">Show only surgeons with a numeric ratio</label>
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
        <section aria-labelledby="results-heading" style={{ marginTop: "2rem" }} data-testid="tab2-results">
          <h2 id="results-heading" tabIndex={-1} style={{ marginTop: 0 }}>
            {total === 0
              ? `No surgeons found within ${radius} miles of ${zip5}`
              : `${resultCountText(total)} within ${radius} miles of ${zip5}`}
          </h2>

          {total === 0 ? (
            <div className="card" style={{ marginBottom: "1rem" }}>
              <p>
                No {regionWord} surgeons from this list are within {radius} miles of ZIP code {zip5}. The list only includes surgeons with enough published Medicare counts.
              </p>
              {next ? (
                <Link className="btn no-print" href={homeHref("zip", { ...params, radius: next })} data-testid="expand-radius">
                  Search again within {next} miles
                </Link>
              ) : (
                <p>This is the largest distance. Try a different ZIP code or the other spine region.</p>
              )}
            </div>
          ) : (
            <>
              <p className="print-only">
                Printed from Global Spine Evidence. ZIP code {zip5}, within {radius} miles, {regionWord} region{numericOnly ? ", numeric ratios only" : ""}.
              </p>
              <PrintButton />
              {hasSuppressed ? (
                <p className="note" style={{ marginTop: "1rem" }}>
                  {SUPPRESSED_EXPLANATION}
                </p>
              ) : null}

              {focused.length > 0 ? (
                <section aria-labelledby="group-focused" style={{ marginTop: "1.5rem" }}>
                  <h3 id="group-focused" style={{ marginTop: 0 }}>
                    {DECOMP_FOCUSED_LABEL}
                  </h3>
                  <p>{DECOMP_FOCUSED_EXPLANATION}</p>
                  <ul className="result-list">
                    {focused.map((r) => (
                      <Tab2Card key={r.npi} row={r} headingLevel={4} />
                    ))}
                  </ul>
                </section>
              ) : null}

              {numeric.length > 0 ? (
                <section aria-labelledby="group-numeric" style={{ marginTop: "2rem" }}>
                  <h3 id="group-numeric" style={{ marginTop: 0 }}>
                    {numericGroupHeading(region)}
                  </h3>
                  <ul className="result-list">
                    {numeric.map((r) => (
                      <Tab2Card key={r.npi} row={r} headingLevel={4} />
                    ))}
                  </ul>
                </section>
              ) : null}

              <Pager tab="zip" params={params} page={page} total={total} />
            </>
          )}
        </section>
      ) : null}

      <Announcer message={message} focusId={submitted ? "results-heading" : undefined} />
      <HowToRead />
    </>
  );
}
