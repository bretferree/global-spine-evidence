import Link from "next/link";
import { redirect } from "next/navigation";
import { Announcer } from "@/components/Announcer";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import {
  BADGE_GROUP_INTROS,
  BADGE_TITLES,
  SEARCH_BADGES_NOTE,
  SEARCH_BOUNDS_NOTE,
  type BadgeKind,
} from "@/content/profile";
import { CONTACT_CAVEAT, PAGE_SIZE } from "@/content/site";
import {
  BADGE_SORT_ORDER,
  compareTab2Entries,
  computeBounds,
  hasHiddenYears,
  practiceBadge,
  regionYearCounts,
  type Badge,
  type Bounds,
} from "@/lib/bounds";
import { getYearlyMetricsByNpi, searchTab2All, zipIsKnown } from "@/lib/data";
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

interface Tab2Entry {
  row: Tab2Row;
  bounds: Bounds;
  badge: Badge;
}

export async function ZipTab({ submitted, zip, radius, region, numericOnly, page }: ZipTabProps) {
  const zip5 = parseZip5(zip);
  const zipError = submitted && !zip5 ? "Enter a 5 digit ZIP code, for example 45202." : undefined;

  const params = { zip: zip5 ?? zip, radius, region, numeric: numericOnly, page: undefined };
  let sortedEntries: Tab2Entry[] = [];
  let failed = false;
  let lastPage: number | null = null;
  let unknownZip = false;

  if (submitted && zip5) {
    try {
      const allRows = await searchTab2All({ zip5, radius, region, numericOnly });
      if (allRows.length > 0) {
        const yearlyByNpi = await getYearlyMetricsByNpi(allRows.map((r) => r.npi));
        sortedEntries = allRows
          .map((row) => {
            const yearly = yearlyByNpi.get(row.npi);
            if (!yearly || yearly.length === 0) {
              throw new Error(`Missing yearly metrics for surgeon ${row.npi}.`);
            }
            const bounds = computeBounds(regionYearCounts(yearly, region));
            const badge = practiceBadge(bounds);
            return { row, bounds, badge };
          })
          .sort((a, b) =>
            compareTab2Entries(
              { badge: a.badge, bounds: a.bounds, distance_miles: a.row.distance_miles, npi: a.row.npi },
              { badge: b.badge, bounds: b.bounds, distance_miles: b.row.distance_miles, npi: b.row.npi },
            ),
          );
        const maxPage = Math.ceil(sortedEntries.length / PAGE_SIZE);
        if (page > maxPage) lastPage = maxPage;
      }
    } catch {
      failed = true;
    }
    if (!failed && sortedEntries.length === 0 && lastPage === null) unknownZip = (await zipIsKnown(zip5)) === false;
  }
  if (lastPage !== null) redirect(homeHref("zip", { ...params, page: lastPage > 1 ? lastPage : undefined }));

  const total = sortedEntries.length;
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageEntries = sortedEntries.slice(pageStart, pageStart + PAGE_SIZE);
  const regionWord = region === "lumbar" ? "lumbar" : "cervical";
  const next = nextRadius(radius);
  const showResults = submitted && zip5 && !failed;
  const anyHidden = pageEntries.some((e) => hasHiddenYears(e.bounds));
  const firstShown = pageStart + 1;
  const lastShown = pageStart + pageEntries.length;

  const badgeTotals: Record<BadgeKind, number> = {
    motion_preserving: 0,
    balanced: 0,
    unclassified: 0,
    fusion_heavy: 0,
    low_volume: 0,
  };
  for (const e of sortedEntries) badgeTotals[e.badge.kind] += 1;

  const groupedOnPage = BADGE_SORT_ORDER.map((kind) => ({
    kind,
    totalInSearch: badgeTotals[kind],
    items: pageEntries.filter((e) => e.badge.kind === kind),
  })).filter((g) => g.items.length > 0);

  const summaryKinds: BadgeKind[] = BADGE_SORT_ORDER.filter(
    (k) => k === "motion_preserving" || k === "balanced" || k === "unclassified" || badgeTotals[k] > 0,
  );
  const badgeSummaryText = summaryKinds
    .map((k) => `${badgeTotals[k].toLocaleString("en-US")} ${BADGE_TITLES[k]}`)
    .join(", ");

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
          <label htmlFor="numeric">Show only surgeons with published fusion counts</label>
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
            {unknownZip
              ? `ZIP code ${zip5} was not found`
              : total === 0
                ? `No surgeons found within ${radius} miles of ${zip5}`
                : `${resultCountText(total)} within ${radius} miles of ${zip5}`}
          </h2>

          {unknownZip ? (
            <div className="card" style={{ marginBottom: "1rem" }} data-testid="unknown-zip">
              <p style={{ marginBottom: 0 }}>
                ZIP code {zip5} is not in our list of ZIP codes, so the distance to each surgeon can&apos;t be measured from it. Please check the number, or try a nearby ZIP code.
              </p>
            </div>
          ) : total === 0 ? (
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
                Printed from Global Spine Evidence. ZIP code {zip5}, within {radius} miles, {regionWord} region{numericOnly ? ", published fusion counts only" : ""}.
                {total > pageEntries.length ? ` This printout shows results ${firstShown} to ${lastShown} of ${total}.` : ""}
              </p>
              <PrintButton />
              <p className="badge-summary" data-testid="badge-summary">
                Sorted with Motion-Preserving Focus surgeons first, followed by balanced and mixed practices. In this search: {badgeSummaryText}.
              </p>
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

              {groupedOnPage.map((group) => {
                const heading =
                  group.items.length === group.totalInSearch
                    ? `${BADGE_TITLES[group.kind]} (${group.totalInSearch.toLocaleString("en-US")})`
                    : `${BADGE_TITLES[group.kind]} (showing ${group.items.length.toLocaleString("en-US")} of ${group.totalInSearch.toLocaleString("en-US")} on this page)`;
                return (
                  <section
                    key={group.kind}
                    aria-labelledby={`group-${group.kind}`}
                    style={{ marginTop: "1.75rem" }}
                    data-testid={`badge-group-${group.kind}`}
                  >
                    <h3 id={`group-${group.kind}`} style={{ marginTop: 0 }}>
                      {heading}
                    </h3>
                    <p>{BADGE_GROUP_INTROS[group.kind]}</p>
                    <ul className="result-list">
                      {group.items.map((e) => (
                        <Tab2Card key={e.row.npi} row={e.row} bounds={e.bounds} badge={e.badge} headingLevel={4} />
                      ))}
                    </ul>
                  </section>
                );
              })}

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
