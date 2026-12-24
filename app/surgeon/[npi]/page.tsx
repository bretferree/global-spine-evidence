import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CervicalNote } from "@/components/CervicalNote";
import { HowToRead } from "@/components/HowToRead";
import { MarkedText } from "@/components/MarkedText";
import { PracticeBadge, TdrBadge } from "@/components/PracticeBadge";
import { PrintButton } from "@/components/PrintButton";
import { CONTACT_CAVEAT, SUPPRESSED_EXPLANATION } from "@/content/site";
import {
  BADGE_REGIONS,
  BADGES_NOTE,
  BAR_DECOMP_LABEL,
  BAR_FUSION_LABEL,
  BOUNDS_NOTE,
  CPT_GROUP_KINDS,
  CPT_NAMES,
  NECK_NEXT_STEP_BOLD,
  NECK_NEXT_STEP_TEXT,
  PLAIN_SUMMARY_LABEL,
  RATIO_LABEL,
  RED_NEXT_STEP_BOLD,
  RED_NEXT_STEP_LABEL,
  RED_NEXT_STEP_TAB,
  RED_NEXT_STEP_TEXT,
  REGION_TITLES,
  SURGICAL_BALANCE_TITLE,
  TOP_PROCEDURES_NONE,
  TOP_PROCEDURES_NOTE,
  TOP_PROCEDURES_TITLE,
} from "@/content/profile";
import {
  barText,
  barWidths,
  plainSummary,
  ratioDisplay,
  ratioQualifier,
  regionBadge,
  surgeonRef,
  topProcedures,
  yearRatioText,
  yearSpan,
  type Bounds,
  type Region,
} from "@/lib/bounds";
import { getDataCoverage, getSurgeonProfile } from "@/lib/data";
import {
  coverageNote,
  formatAddress,
  formatCount,
  SUPPRESSED_LONG,
  SUPPRESSED_SHORT,
  formatPooledCount,
  formatPercent,
  formatYearTotal,
  telHref,
} from "@/lib/format";
import { homeHref } from "@/lib/search-params";
import type { RegionSummary, SurgeonProfile, YearlyRow } from "@/lib/types";

type Params = Promise<{ npi: string }>;

const NPI_RE = /^\d{10}$/;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { npi } = await params;
  if (!NPI_RE.test(npi)) return { title: "Surgeon not found" };
  try {
    const profile = await getSurgeonProfile(npi);
    return { title: profile ? profile.surgeon.full_name : "Surgeon not found" };
  } catch {
    return { title: "Surgeon" };
  }
}

export default async function SurgeonPage({ params }: { params: Params }) {
  const { npi } = await params;
  if (!NPI_RE.test(npi)) notFound();
  let profile: SurgeonProfile | null = null;
  let failed = false;
  try {
    profile = await getSurgeonProfile(npi);
  } catch {
    failed = true;
  }
  if (failed) {
    return (
      <article>
        <h1>Surgeon page not available</h1>
        <p className="error-box" role="alert">
          This surgeon&apos;s numbers could not be loaded just now. Please try again in a moment.
        </p>
      </article>
    );
  }
  if (!profile) notFound();

  const coverage = await getDataCoverage();
  const years = yearsToShow(coverage?.years_included ?? [], profile);
  const s = profile.surgeon;
  const tel = telHref(s.phone);
  const address = formatAddress(s);
  const yearly = new Map(profile.yearly.map((y) => [y.data_year, y]));
  const place = [s.city, s.state_code].filter(Boolean).join(", ");
  const who = surgeonRef(s.last_name);
  const badges = {
    lumbar: regionBadge(profile.yearly, "lumbar"),
    cervical: regionBadge(profile.yearly, "cervical"),
  };

  return (
    <article>
      <h1>{s.full_name}</h1>
      <p style={{ marginBottom: "0.25rem" }}>{s.primary_specialty ?? s.cms_specialty}</p>
      <p>
        {place ? `${place} | ` : null}
        <abbr title="National Provider Identifier">NPI</abbr>: {s.npi}
      </p>

      <section aria-labelledby="badges-heading" data-testid="practice-badges">
        <h2 id="badges-heading" className="sr-only">
          Practice pattern
        </h2>
        <ul className="badge-list">
          {BADGE_REGIONS.map((region) => (
            <li key={region}>
              <PracticeBadge value={badges[region]} />
              {badges[region].badge.kind === "fusion_heavy" ? <NextStep region={region} /> : null}
              <TdrBadge count={badges[region].tdr} />
            </li>
          ))}
        </ul>
        <p className="hint">{BADGES_NOTE}</p>
      </section>

      <p style={{ marginBottom: "0.25rem" }}>
        <strong>Practice:</strong> {s.facility_name ?? "Not listed"}
      </p>
      {address ? <p style={{ marginBottom: "0.25rem" }}>{address}</p> : null}
      <p>
        Phone: {s.phone ? tel ? <a href={tel}>{s.phone}</a> : s.phone : "not listed"}
      </p>
      <p className="hint">{CONTACT_CAVEAT}</p>
      <PrintButton label="Print This Page" />

      <RegionSection
        region="lumbar"
        profile={profile}
        years={years}
        yearly={yearly}
        bounds={badges.lumbar.bounds}
        who={who}
      />
      <RegionSection
        region="cervical"
        profile={profile}
        years={years}
        yearly={yearly}
        bounds={badges.cervical.bounds}
        who={who}
      />

      <HowToRead />
    </article>
  );
}

/** Under a red badge: Dr. Ferree's second-opinion advice for that region, with a link to its search. */
function NextStep({ region }: { region: Region }) {
  const neck = region === "cervical";
  return (
    <p className="note" data-testid={`${region}-next-step`}>
      <strong>{RED_NEXT_STEP_LABEL}</strong>{" "}
      <MarkedText
        text={neck ? NECK_NEXT_STEP_TEXT : RED_NEXT_STEP_TEXT}
        bold={neck ? NECK_NEXT_STEP_BOLD : RED_NEXT_STEP_BOLD}
        link={{ phrase: RED_NEXT_STEP_TAB, href: homeHref("zip", neck ? { region } : {}) }}
      />
    </p>
  );
}

/** The visual summary for one region: plain-English sentence, side-by-side bars and the ratio. */
function SurgicalBalance({ region, bounds, who }: { region: Region; bounds: Bounds; who: string }) {
  const display = ratioDisplay(bounds);
  const widths = barWidths(bounds);
  const qualifier = ratioQualifier(display.kind);
  const span = yearSpan(bounds);
  const anyHidden = bounds.dHidden.length > 0 || bounds.fHidden.length > 0;
  const bars = [
    { key: "decomp", label: BAR_DECOMP_LABEL, width: widths.decomp, text: barText(bounds, "decomp") },
    { key: "fusion", label: BAR_FUSION_LABEL, width: widths.fusion, text: barText(bounds, "fusion") },
  ] as const;
  return (
    <div className="balance" data-testid={`${region}-balance`}>
      <h3>
        {SURGICAL_BALANCE_TITLE}
        {span ? ` (${span} Medicare Claims)` : ""}
      </h3>
      <p data-testid={`${region}-summary`}>
        <strong>{PLAIN_SUMMARY_LABEL}</strong> {plainSummary(bounds, region, who)}
      </p>
      {bounds.years.length > 0 ? (
        <>
          <dl className="bars">
            {bars.map((bar) => (
              <div key={bar.key} className="bar-row">
                <dt>{bar.label}</dt>
                <dd>
                  <span className="bar-track" aria-hidden="true">
                    <span className={`bar-fill bar-${bar.key}`} style={{ width: `${bar.width}%` }} />
                  </span>
                  <span className="bar-text">{bar.text}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="ratio-line" data-testid={`${region}-ratio`}>
            <strong>{RATIO_LABEL}:</strong> {display.text}
            {qualifier ? ` (${qualifier})` : ""}
          </p>
          {anyHidden ? <p className="hint">{BOUNDS_NOTE}</p> : null}
        </>
      ) : null}
    </div>
  );
}

/** The region's most-performed CPT codes, from the published per-code counts. */
function TopProcedures({ region, profile, bounds }: { region: Region; profile: SurgeonProfile; bounds: Bounds }) {
  const list = topProcedures(profile.cpt_breakdown, region);
  const headingId = `${region}-top-procedures-heading`;
  return (
    <div data-testid={`${region}-top-procedures`}>
      <h3 id={headingId}>{TOP_PROCEDURES_TITLE}</h3>
      {list.length > 0 ? (
        <ol className="top-procedures" aria-labelledby={headingId}>
          {list.map((p) => (
            <li key={p.code}>
              <span className="top-procedure-name">{CPT_NAMES[p.code] ?? `CPT ${p.code}`}</span>{" "}
              (CPT {p.code}, {CPT_GROUP_KINDS[p.group] ?? "spine procedure"}): <strong>{p.total.toLocaleString("en-US")}</strong>
              {bounds.years.length > 0
                ? `, published in ${p.years.length} of ${bounds.years.length} ${bounds.years.length === 1 ? "year" : "years"}`
                : ""}
            </li>
          ))}
        </ol>
      ) : (
        <p>{TOP_PROCEDURES_NONE}</p>
      )}
      <p className="hint">{TOP_PROCEDURES_NOTE}</p>
    </div>
  );
}

function RegionSection({
  region,
  profile,
  years,
  yearly,
  bounds,
  who,
}: {
  region: Region;
  profile: SurgeonProfile;
  years: number[];
  yearly: Map<number, YearlyRow>;
  bounds: Bounds;
  who: string;
}) {
  const sum: RegionSummary = region === "lumbar" ? profile.multiyear_summary.lumbar : profile.multiyear_summary.cervical;
  const title = REGION_TITLES[region];
  const ms = profile.multiyear_summary;
  // The years CMS published each count in, from the yearly rows.
  const decompYears = profile.yearly
    .filter((y) => (region === "lumbar" ? y.lumbar_decomp : y.cervical_decomp) !== null)
    .map((y) => y.data_year);
  const fusionYears = profile.yearly
    .filter((y) => (region === "lumbar" ? y.lumbar_fusion : y.cervical_fusion) !== null)
    .map((y) => y.data_year);

  const headingId = `${region}-heading`;
  const tableId = `${region}-year-table`;

  return (
    <section aria-labelledby={headingId} data-testid={`${region}-section`}>
      <h2 id={headingId}>{title}</h2>
      {region === "cervical" ? <CervicalNote /> : null}
      <SurgicalBalance region={region} bounds={bounds} who={who} />
      <TopProcedures region={region} profile={profile} bounds={bounds} />
      <h3>Multi-Year Combined Summary</h3>
      <dl className="facts facts-tiles">
        <div>
          <dt>Total Primary Surgeries Reported by CMS</dt>
          <dd>{formatPooledCount(sum.total_primary_surgeries)}</dd>
        </div>
        <div>
          <dt>Decompression-Only</dt>
          <dd>{formatPooledCount(sum.decompression_only)}</dd>
        </div>
        <div>
          <dt>Surgeries Including a Fusion</dt>
          <dd>{formatPooledCount(sum.fusion)}</dd>
        </div>
        <div>
          <dt>% Decompression-Only</dt>
          <dd>{formatPercent(sum.decomp_pct)}</dd>
        </div>
        {region === "cervical" ? (
          <>
            <div>
              <dt>Cervical Disc Replacement (22856)</dt>
              <dd>{formatPooledCount(sum.cervical_cdr_22856 ?? null)}</dd>
            </div>
            <div>
              <dt>ACDF Neck Fusion (22551)</dt>
              <dd>{formatPooledCount(sum.acdf_22551 ?? null)}</dd>
            </div>
          </>
        ) : null}
      </dl>
      <p className="hint" data-testid={`${region}-coverage-note`}>
        {region === "cervical"
          ? "This total adds the decompression and fusion services CMS reported. It leaves out counts CMS did not publish and cervical disc replacements, which are shown on their own. The actual number of operations may differ."
          : "This total adds the decompression and fusion services CMS reported. It leaves out counts CMS did not publish. The actual number of operations may differ."}{" "}
        {coverageNote({
          years_min: ms.years_min,
          years_max: ms.years_max,
          decomp_years_reported: sum.decomp_years_reported,
          fusion_years_reported: sum.fusion_years_reported,
          decomp_years: decompYears,
          fusion_years: fusionYears,
          compared: "the percentage above",
        })}
      </p>

      <h3>Year-by-Year</h3>
      <div className="table-scroll" role="region" aria-labelledby={`${tableId}-cap`} tabIndex={0}>
        <table className="data-table" id={tableId}>
          <caption id={`${tableId}-cap`}>
            {title}: counts for each year, {years[0]} to {years[years.length - 1]}
          </caption>
          <thead>
            <tr>
              <th scope="col">Year</th>
              <th scope="col" className="num">Decompression-Only</th>
              <th scope="col" className="num">Fusion</th>
              <th scope="col" className="num">Published Total</th>
              <th scope="col" className="num col-ratio">Ratio</th>
              <th scope="col" className="num">% Decompression-Only</th>
              {region === "cervical" ? <th scope="col" className="num">Disc Replacement (22856)</th> : null}
            </tr>
          </thead>
          <tbody>
            {years.map((year) => {
              const y = yearly.get(year);
              const cols = region === "cervical" ? 6 : 5;
              if (!y) {
                return (
                  <tr key={year}>
                    <th scope="row">{year}</th>
                    <td colSpan={cols}>Not published by CMS for this surgeon</td>
                  </tr>
                );
              }
              const r =
                region === "lumbar"
                  ? { d: y.lumbar_decomp, f: y.lumbar_fusion, t: y.lumbar_total, pct: y.lumbar_decomp_pct }
                  : { d: y.cervical_decomp, f: y.cervical_fusion, t: y.cervical_total, pct: y.cervical_decomp_pct };
              return (
                <tr key={year}>
                  <th scope="row">{year}</th>
                  <td className="num"><CountText value={r.d} /></td>
                  <td className="num"><CountText value={r.f} /></td>
                  <td className="num">{formatYearTotal(r.t)}</td>
                  <td className="num">{yearRatioText({ year, decomp: r.d ?? null, fusion: r.f ?? null })}</td>
                  <td className="num">{formatPercent(r.pct)}</td>
                  {region === "cervical" ? <td className="num"><CountText value={y.cervical_cdr} /></td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="hint">
        {SUPPRESSED_EXPLANATION} When one count is left out, the year&apos;s ratio is shown as a floor or ceiling, counting the hidden count as 0 to 10. &quot;Not published&quot; in the total column means CMS published neither count that year.
      </p>
    </section>
  );
}

/**
 * The years for the yearly table: the live years from get_data_coverage(), and any year
 * the profile itself has. When the coverage request fails, the profile's own span is used.
 */
function yearsToShow(live: number[], profile: SurgeonProfile): number[] {
  const set = new Set<number>(live.filter((y) => Number.isFinite(y)));
  for (const y of profile.yearly) set.add(y.data_year);
  if (live.length === 0) {
    const { years_min: min, years_max: max } = profile.multiyear_summary;
    if (min != null && max != null) for (let y = min; y <= max; y += 1) set.add(y);
  }
  if (set.size === 0) return [2019, 2020, 2021, 2022, 2023, 2024];
  const sorted = Array.from(set).sort((a, b) => a - b);
  const all: number[] = [];
  for (let y = sorted[0]; y <= sorted[sorted.length - 1]; y += 1) all.push(y);
  return all;
}

/** A yearly count. A count CMS left out shows as "<11" and is read out by screen readers as "fewer than 11". */
function CountText({ value }: { value: number | null | undefined }) {
  const text = formatCount(value);
  if (text !== SUPPRESSED_SHORT) return <>{text}</>;
  return (
    <>
      <span aria-hidden="true">{SUPPRESSED_SHORT}</span>
      <span className="sr-only">{SUPPRESSED_LONG}</span>
    </>
  );
}
