import Link from "next/link";
import { redirect } from "next/navigation";
import { Announcer } from "@/components/Announcer";
import { CervicalNote } from "@/components/CervicalNote";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import {
  BADGE_GROUP_INTROS,
  LOW_BACK_ON_PROFILE_NOTE,
  NECK_BADGE_GROUP_INTROS,
  NECK_SORT_TEXT,
  REGION_BADGE_TITLES,
  SEARCH_BADGES_NOTE,
  SEARCH_COUNTS_NOTE,
  type BadgeKind,
} from "@/content/profile";
import { PAGE_SIZE } from "@/content/site";
import { BADGE_SORT_ORDER, compareNeckEntries, compareTab2Entries } from "@/lib/bounds";
import { searchTab2All, searchTab3All, withRegionBadges, zipIsKnown } from "@/lib/data";
import { combineNeckRows, possibleGreenRows } from "@/lib/search-build";
import { resultCountText } from "@/lib/format";
import { homeHref } from "@/lib/search-params";
import { nextRadius, parseZip5 } from "@/lib/zip";
import { RadiusField, ZipField } from "./Fields";
import { Pager } from "./Pager";
import { NearYouCard, type BadgedSurgeon } from "./SurgeonCards";

export interface ZipTabProps {
  submitted: boolean;
  zip: string;
  radius: number;
  region: "lumbar" | "cervical";
  page: number;
}

// The "Show only surgeons with published fusion counts" checkbox was taken off this form on
// December 20, 2026 (Dr. Ferree), so no surgeon whose yearly fusion counts CMS hid is filtered out;
// an old address with numeric=1 now shows the whole list.
function ZipForm({ zip, zipError, radius, region }: { zip: string; zipError?: string; radius: number; region: "lumbar" | "cervical" }) {
  return (
    <form method="get" action="/" role="search" aria-label="Surgical Judgment Near You" noValidate>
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

/**
 * Low back: every surgeon the database's low back search returns, and every other surgeon within the
 * distance with a green badge (possibleGreenRows), by badge, lowest possible ratio, distance and count.
 */
async function lowBackList(zip5: string, radius: number): Promise<BadgedSurgeon[]> {
  const [rows, decompRows] = await Promise.all([
    searchTab2All({ zip5, radius, region: "lumbar", numericOnly: false }),
    searchTab3All({ zip5, radius, procedure: "lumbar_decomp" }),
  ]);
  const listed = new Set(rows.map((row) => row.npi));
  const surgeons = await withRegionBadges(
    [
      ...rows.map((row) => ({ row, count: row.decomp_volume })),
      ...possibleGreenRows(rows, decompRows).map((row) => ({ row, count: row.procedure_volume })),
    ],
    "lumbar",
  );
  return surgeons
    .filter((s) => listed.has(s.row.npi) || s.badge.badge.kind === "motion_preserving")
    .sort((a, b) => compareTab2Entries(ranked(a), ranked(b)));
}

/**
 * Neck: every surgeon with a published posterior cervical decompression or disc replacement count,
 * without the red neck badges, by badge, lowest possible decompression share, distance and count; those
 * with disc replacements alone come last, by disc replacement count. The count on the card is the
 * published decompressions alone; disc replacements are in their own badge (Dr. Ferree, December 24, 2026).
 */
async function neckList(zip5: string, radius: number): Promise<BadgedSurgeon[]> {
  const [decompRows, discRows] = await Promise.all([
    searchTab3All({ zip5, radius, procedure: "cervical_decomp" }),
    searchTab3All({ zip5, radius, procedure: "cervical_cdr" }),
  ]);
  const found = combineNeckRows(decompRows, discRows).map((e) => ({ row: e.row, count: e.pcf }));
  const surgeons = await withRegionBadges(found, "cervical");
  return surgeons
    .filter((s) => s.badge.badge.kind !== "fusion_heavy")
    .sort((a, b) => compareNeckEntries(ranked(a), ranked(b)));
}

const ranked = ({ row, badge }: BadgedSurgeon) => ({ ...badge, distance_miles: row.distance_miles, npi: row.npi });

/** What differs between the two lists apart from the surgeons themselves. */
const LISTS = {
  lumbar: {
    load: lowBackList,
    intros: BADGE_GROUP_INTROS as Partial<Record<BadgeKind, string>>,
    none: "The list only includes surgeons with enough published Medicare counts.",
  },
  cervical: {
    load: neckList,
    intros: NECK_BADGE_GROUP_INTROS,
    none: "The list only includes surgeons with a published posterior cervical decompression or cervical disc replacement count, and leaves out those with a red neck badge.",
  },
};

export async function ZipTab({ submitted, zip, radius, region, page }: ZipTabProps) {
  const zip5 = parseZip5(zip);
  const zipError = submitted && !zip5 ? "Enter a 5 digit ZIP code, for example 45202." : undefined;
  const list = LISTS[region];
  const titles = REGION_BADGE_TITLES[region];

  const params = { zip: zip5 ?? zip, radius, region, page: undefined };
  let surgeons: BadgedSurgeon[] = [];
  let failed = false;
  let lastPage: number | null = null;
  let unknownZip = false;

  if (submitted && zip5) {
    try {
      surgeons = await list.load(zip5, radius);
      const maxPage = Math.ceil(surgeons.length / PAGE_SIZE);
      if (surgeons.length > 0 && page > maxPage) lastPage = maxPage;
    } catch {
      failed = true;
    }
    if (!failed && surgeons.length === 0) unknownZip = (await zipIsKnown(zip5)) === false;
  }
  if (lastPage !== null) redirect(homeHref("zip", { ...params, page: lastPage > 1 ? lastPage : undefined }));

  const total = surgeons.length;
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageEntries = surgeons.slice(pageStart, pageStart + PAGE_SIZE);
  const next = nextRadius(radius);
  const showResults = submitted && zip5 && !failed;
  const firstShown = pageStart + 1;
  const lastShown = pageStart + pageEntries.length;

  const badgeTotals: Record<BadgeKind, number> = {
    motion_preserving: 0,
    balanced: 0,
    unclassified: 0,
    fusion_heavy: 0,
    low_volume: 0,
  };
  for (const s of surgeons) badgeTotals[s.badge.badge.kind] += 1;

  const groupedOnPage = BADGE_SORT_ORDER.map((kind) => ({
    kind,
    totalInSearch: badgeTotals[kind],
    items: pageEntries.filter((s) => s.badge.badge.kind === kind),
  })).filter((g) => g.items.length > 0);

  const summaryKinds: BadgeKind[] = BADGE_SORT_ORDER.filter(
    (k) => k === "motion_preserving" || k === "balanced" || k === "unclassified" || badgeTotals[k] > 0,
  );
  const badgeSummaryText = summaryKinds
    .map((k) => `${badgeTotals[k].toLocaleString("en-US")} ${titles[k]}`)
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
                No {region} surgeons from this list are within {radius} miles of ZIP code {zip5}. {list.none}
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
                Printed from Global Spine Evidence. ZIP code {zip5}, within {radius} miles, {region} region.
                {total > pageEntries.length ? ` This printout shows results ${firstShown} to ${lastShown} of ${total}.` : ""}
              </p>
              <PrintButton />
              <p className="badge-summary" data-testid="badge-summary">
                Sorted with {titles.motion_preserving} surgeons first, followed by {titles.balanced} and {titles.unclassified}. In this search: {badgeSummaryText}.
                {region === "cervical" ? ` ${NECK_SORT_TEXT}` : ""}
              </p>
              {region === "cervical" ? (
                <>
                  <CervicalNote />
                  <p className="note" data-testid="low-back-note">
                    {LOW_BACK_ON_PROFILE_NOTE}
                  </p>
                </>
              ) : null}
              <p className="hint" style={{ marginTop: "0.75rem" }}>
                {SEARCH_COUNTS_NOTE} {SEARCH_BADGES_NOTE}
              </p>

              {groupedOnPage.map((group) => {
                const heading =
                  group.items.length === group.totalInSearch
                    ? `${titles[group.kind]} (${group.totalInSearch.toLocaleString("en-US")})`
                    : `${titles[group.kind]} (showing ${group.items.length.toLocaleString("en-US")} of ${group.totalInSearch.toLocaleString("en-US")} on this page)`;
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
                    <p>{list.intros[group.kind]}</p>
                    <ul className="result-list">
                      {group.items.map((s) => (
                        <NearYouCard key={s.row.npi} surgeon={s} />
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
      <HowToRead collapsible />
    </>
  );
}
