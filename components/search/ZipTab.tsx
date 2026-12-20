import Link from "next/link";
import { redirect } from "next/navigation";
import { Announcer } from "@/components/Announcer";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import {
  BADGE_GROUP_INTROS,
  BADGE_TITLES,
  CERVICAL_NOTE,
  CERVICAL_NOTE_TITLE,
  LOW_BACK_NOTE,
  LOW_BACK_NOTE_TITLE,
  NECK_COUNTS_NOTE,
  NECK_SORT_TEXT,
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
import { getYearlyMetricsByNpi, searchTab2All, searchTab3All, zipIsKnown } from "@/lib/data";
import { combineNeckRows, type NeckEntry } from "@/lib/search-build";
import { resultCountText } from "@/lib/format";
import { homeHref } from "@/lib/search-params";
import type { Tab2Row } from "@/lib/types";
import { nextRadius, parseZip5 } from "@/lib/zip";
import { RadiusField, ZipField } from "./Fields";
import { Pager } from "./Pager";
import { NeckCard, Tab2Card, type LowBack } from "./SurgeonCards";

export interface ZipTabProps {
  submitted: boolean;
  zip: string;
  radius: number;
  region: "lumbar" | "cervical";
  page: number;
}

interface Tab2Entry {
  row: Tab2Row;
  bounds: Bounds;
  badge: Badge;
}

export async function ZipTab(props: ZipTabProps) {
  // The neck has its own list and order (Dr. Ferree, December 19, 2026); the low back is unchanged.
  return props.region === "cervical" ? <NeckZipTab {...props} /> : <LumbarZipTab {...props} />;
}

// The "Show only surgeons with published fusion counts" checkbox was taken off this form on
// December 20, 2026 (Dr. Ferree), so no surgeon whose yearly fusion counts CMS hid is filtered out;
// an old address with numeric=1 now shows the whole list.
function ZipForm({ zip, zipError, radius, region }: { zip: string; zipError?: string; radius: number; region: "lumbar" | "cervical" }) {
  return (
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
      <button type="submit" className="btn">
        Find surgeons
      </button>
    </form>
  );
}

function ZipErrors({ zipError, failed }: { zipError?: string; failed: boolean }) {
  return (
    <>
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
    </>
  );
}

function UnknownZip({ zip5 }: { zip5: string | null }) {
  return (
    <div className="card" style={{ marginBottom: "1rem" }} data-testid="unknown-zip">
      <p style={{ marginBottom: 0 }}>
        ZIP code {zip5} is not in our list of ZIP codes, so the distance to each surgeon can&apos;t be measured from it. Please check the number, or try a nearby ZIP code.
      </p>
    </div>
  );
}

interface NeckShown {
  entry: NeckEntry;
  bounds: Bounds;
  lowBack: LowBack;
}

/** Neck: every surgeon with a published posterior cervical decompression or disc replacement count, by their sum, then distance. */
async function NeckZipTab({ submitted, zip, radius, region, page }: ZipTabProps) {
  const zip5 = parseZip5(zip);
  const zipError = submitted && !zip5 ? "Enter a 5 digit ZIP code, for example 45202." : undefined;
  const params = { zip: zip5 ?? zip, radius, region, page: undefined };
  let all: NeckEntry[] = [];
  let shown: NeckShown[] = [];
  let failed = false;
  let lastPage: number | null = null;
  let unknownZip = false;

  if (submitted && zip5) {
    try {
      const [pcfRows, cdrRows] = await Promise.all([
        searchTab3All({ zip5, radius, procedure: "cervical_decomp" }),
        searchTab3All({ zip5, radius, procedure: "cervical_cdr" }),
      ]);
      all = combineNeckRows(pcfRows, cdrRows, false);
      const maxPage = Math.ceil(all.length / PAGE_SIZE);
      if (all.length > 0 && page > maxPage) lastPage = maxPage;
      const pageEntries = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      if (pageEntries.length > 0) {
        const yearlyByNpi = await getYearlyMetricsByNpi(pageEntries.map((e) => e.row.npi));
        shown = pageEntries.map((entry) => {
          const yearly = yearlyByNpi.get(entry.row.npi);
          if (!yearly || yearly.length === 0) {
            throw new Error(`Missing yearly metrics for surgeon ${entry.row.npi}.`);
          }
          // The low back badge comes from the same yearly rows, as on the surgeon page: with no
          // published low back count in any year it is the gray Low Medicare Volume badge.
          const lowBackBounds = computeBounds(regionYearCounts(yearly, "lumbar"));
          return {
            entry,
            bounds: computeBounds(regionYearCounts(yearly, "cervical")),
            lowBack: { bounds: lowBackBounds, badge: practiceBadge(lowBackBounds) },
          };
        });
      }
    } catch {
      failed = true;
    }
    if (!failed && all.length === 0) unknownZip = (await zipIsKnown(zip5)) === false;
  }
  if (lastPage !== null) redirect(homeHref("zip", { ...params, page: lastPage > 1 ? lastPage : undefined }));

  const total = all.length;
  const pageStart = (page - 1) * PAGE_SIZE;
  const next = nextRadius(radius);
  const showResults = submitted && zip5 && !failed;
  const anyHidden = shown.some((s) => hasHiddenYears(s.bounds));
  const firstShown = pageStart + 1;
  const lastShown = pageStart + shown.length;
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
      <ZipForm zip={zip} zipError={zipError} radius={radius} region={region} />
      <ZipErrors zipError={zipError} failed={failed} />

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
            <UnknownZip zip5={zip5} />
          ) : total === 0 ? (
            <div className="card" style={{ marginBottom: "1rem" }}>
              <p>
                No surgeons with a published posterior cervical decompression or cervical disc replacement count are within {radius} miles of ZIP code {zip5}.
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
                Printed from Global Spine Evidence. ZIP code {zip5}, within {radius} miles, cervical region.
                {total > shown.length ? ` This printout shows results ${firstShown} to ${lastShown} of ${total}.` : ""}
              </p>
              <PrintButton />
              <p className="badge-summary" data-testid="neck-sort-summary">
                {NECK_SORT_TEXT}
              </p>
              <div className="note" data-testid="cervical-note">
                <p style={{ marginBottom: "0.25rem" }}>
                  <strong>{CERVICAL_NOTE_TITLE}</strong>
                </p>
                <p style={{ marginBottom: 0 }}>{CERVICAL_NOTE}</p>
              </div>
              <div className="note" data-testid="low-back-note">
                <p style={{ marginBottom: "0.25rem" }}>
                  <strong>{LOW_BACK_NOTE_TITLE}</strong>
                </p>
                <p style={{ marginBottom: 0 }}>{LOW_BACK_NOTE}</p>
              </div>
              <p className="hint" style={{ marginTop: "0.75rem" }}>
                {NECK_COUNTS_NOTE}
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
              <ul className="result-list" style={{ marginTop: "1.5rem" }}>
                {shown.map((s) => (
                  <NeckCard key={s.entry.row.npi} entry={s.entry} bounds={s.bounds} lowBack={s.lowBack} headingLevel={3} />
                ))}
              </ul>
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

async function LumbarZipTab({ submitted, zip, radius, region, page }: ZipTabProps) {
  const zip5 = parseZip5(zip);
  const zipError = submitted && !zip5 ? "Enter a 5 digit ZIP code, for example 45202." : undefined;

  const params = { zip: zip5 ?? zip, radius, region, page: undefined };
  let sortedEntries: Tab2Entry[] = [];
  let failed = false;
  let lastPage: number | null = null;
  let unknownZip = false;

  if (submitted && zip5) {
    try {
      const allRows = await searchTab2All({ zip5, radius, region, numericOnly: false });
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
      <ZipForm zip={zip} zipError={zipError} radius={radius} region={region} />
      <ZipErrors zipError={zipError} failed={failed} />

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
            <UnknownZip zip5={zip5} />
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
                Printed from Global Spine Evidence. ZIP code {zip5}, within {radius} miles, {regionWord} region.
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
