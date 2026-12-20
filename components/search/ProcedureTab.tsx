import Link from "next/link";
import { redirect } from "next/navigation";
import { Announcer } from "@/components/Announcer";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import { BADGE_REGIONS, LOW_BACK_NOTE, LOW_BACK_NOTE_TITLE, SEARCH_BADGES_NOTE, SEARCH_BOUNDS_NOTE } from "@/content/profile";
import {
  CONTACT_CAVEAT,
  PAGE_SIZE,
  PROCEDURE_OPTIONS,
  PROCEDURE_REGIONS,
  SINGLE_CODE_PROCEDURES,
  type ProcedureKey,
} from "@/content/site";
import {
  computeBounds,
  hasHiddenYears,
  practiceBadge,
  regionYearCounts,
  type Badge,
  type Bounds,
} from "@/lib/bounds";
import { getCodeTotalsByNpi, getYearlyMetricsByNpi, searchTab3, searchTab3All, zipIsKnown } from "@/lib/data";
import { buildSingleCodeRows } from "@/lib/search-build";
import { resultCountText } from "@/lib/format";
import { homeHref } from "@/lib/search-params";
import type { Tab3Row } from "@/lib/types";
import { nextRadius, parseZip5 } from "@/lib/zip";
import { RadiusField, ZipField } from "./Fields";
import { Pager } from "./Pager";
import { ProcedureField } from "./ProcedureField";
import { Tab3Card, type LowBack } from "./SurgeonCards";

export interface ProcedureTabProps {
  submitted: boolean;
  zip: string;
  radius: number;
  procedure: ProcedureKey;
  page: number;
}

interface Tab3Entry {
  row: Tab3Row;
  bounds: Bounds;
  badge: Badge;
  /** The surgeon's low back bounds and badge, for the neck procedures' cards (December 20, 2026). */
  lowBack: LowBack;
}

export async function ProcedureTab({ submitted, zip, radius, procedure, page }: ProcedureTabProps) {
  const zip5 = parseZip5(zip);
  const zipError = submitted && !zip5 ? "Enter a 5 digit ZIP code, for example 45202." : undefined;
  const procedureLabel = PROCEDURE_OPTIONS.find((p) => p.key === procedure)?.label ?? "";

  const params = { zip: zip5 ?? zip, radius, procedure };
  const region = PROCEDURE_REGIONS[procedure];
  const showBadges = BADGE_REGIONS.includes(region);
  const singleCode = SINGLE_CODE_PROCEDURES[procedure];
  let entries: Tab3Entry[] = [];
  let failed = false;
  let lastPage: number | null = null;
  let unknownZip = false;

  if (submitted && zip5) {
    try {
      let rows: Tab3Row[];
      if (singleCode) {
        // One CPT code on its own: its group's surgeons, each with that code's published count,
        // sorted here (highest count first, then distance) and split into pages.
        const groupRows = await searchTab3All({ zip5, radius, procedure: singleCode.group });
        const totals = await getCodeTotalsByNpi(groupRows.map((r) => r.npi), singleCode.code);
        const all = buildSingleCodeRows(groupRows, totals, procedure, procedureLabel);
        rows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
        if (rows.length === 0 && page > 1 && all.length > 0) lastPage = Math.ceil(all.length / PAGE_SIZE);
      } else {
        rows = await searchTab3({ zip5, radius, procedure, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
        if (rows.length === 0 && page > 1) {
          // A page past the end: find out how many results there are.
          const firstRow = await searchTab3({ zip5, radius, procedure, limit: 1, offset: 0 });
          const count = firstRow[0]?.total_matching_count ?? 0;
          if (count > 0) lastPage = Math.ceil(count / PAGE_SIZE);
        }
      }
      if (rows.length > 0) {
        const yearlyByNpi = await getYearlyMetricsByNpi(rows.map((r) => r.npi));
        entries = rows.map((row) => {
          const yearly = yearlyByNpi.get(row.npi);
          if (!yearly || yearly.length === 0) {
            throw new Error(`Missing yearly metrics for surgeon ${row.npi}.`);
          }
          const bounds = computeBounds(regionYearCounts(yearly, region));
          const badge = practiceBadge(bounds);
          const lowBackBounds = region === "lumbar" ? bounds : computeBounds(regionYearCounts(yearly, "lumbar"));
          return { row, bounds, badge, lowBack: { bounds: lowBackBounds, badge: practiceBadge(lowBackBounds) } };
        });
      }
    } catch {
      failed = true;
    }
    if (!failed && entries.length === 0 && lastPage === null) unknownZip = (await zipIsKnown(zip5)) === false;
  }
  if (lastPage !== null) redirect(homeHref("procedure", { ...params, page: lastPage > 1 ? lastPage : undefined }));

  const total = entries[0]?.row.total_matching_count ?? 0;
  const next = nextRadius(radius);
  const showResults = submitted && zip5 && !failed;
  const anyHidden = entries.some((e) => hasHiddenYears(e.bounds));
  const firstShown = (page - 1) * PAGE_SIZE + 1;
  const lastShown = firstShown + entries.length - 1;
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
      <form method="get" action="/" role="search" aria-label="Find surgeons with high procedure counts" noValidate>
        <input type="hidden" name="tab" value="procedure" />
        <ZipField value={zip} error={zipError} />
        <RadiusField value={radius} />
        <ProcedureField key={procedure} value={procedure} />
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
            Procedure: <strong>{procedureLabel}</strong>. Surgeons with the highest published counts come first.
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
                {total > entries.length ? ` This printout shows results ${firstShown} to ${lastShown} of ${total}.` : ""}
              </p>
              <PrintButton />
              {showBadges ? null : (
                <div className="note" data-testid="low-back-note">
                  <p style={{ marginBottom: "0.25rem" }}>
                    <strong>{LOW_BACK_NOTE_TITLE}</strong>
                  </p>
                  <p style={{ marginBottom: 0 }}>{LOW_BACK_NOTE}</p>
                </div>
              )}
              {anyHidden ? (
                <p className="note" style={{ marginTop: "1rem" }}>
                  {SEARCH_BOUNDS_NOTE}
                </p>
              ) : null}
              <p className="hint" style={{ marginTop: "0.75rem" }}>
                {SEARCH_BADGES_NOTE}
              </p>
              <p className="hint" style={{ marginTop: "0.5rem" }}>
                {CONTACT_CAVEAT}
              </p>
              <ul className="result-list" style={{ marginTop: "1.5rem" }}>
                {entries.map((e) => (
                  <Tab3Card
                    key={e.row.npi}
                    row={e.row}
                    bounds={e.bounds}
                    badge={showBadges ? e.badge : undefined}
                    lowBack={showBadges ? undefined : e.lowBack}
                  />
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
