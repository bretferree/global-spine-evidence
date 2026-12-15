import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import { CONTACT_CAVEAT, DECOMP_FOCUSED_LABEL, SUPPRESSED_EXPLANATION } from "@/content/site";
import { getDataCoverage, getSurgeonProfile } from "@/lib/data";
import {
  coverageNote,
  formatAddress,
  formatCount,
  SUPPRESSED_LONG,
  SUPPRESSED_SHORT,
  formatPooledCount,
  formatPercent,
  formatRatio,
  formatYearTotal,
  ratioFromCounts,
  telHref,
} from "@/lib/format";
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

  return (
    <article>
      <h1>{s.full_name}</h1>
      <p>{s.primary_specialty ?? s.cms_specialty}</p>
      <p style={{ marginBottom: "0.25rem" }}>
        <strong>Practice:</strong> {s.facility_name ?? "Not listed"}
      </p>
      {address ? <p style={{ marginBottom: "0.25rem" }}>{address}</p> : null}
      <p>
        Phone: {s.phone ? tel ? <a href={tel}>{s.phone}</a> : s.phone : "not listed"}
      </p>
      <p className="hint">{CONTACT_CAVEAT}</p>
      <p className="hint">
        National Provider Identifier (NPI): {s.npi}. Numbers below are public Medicare counts, not a rating of this surgeon.
      </p>
      <PrintButton label="Print This Page" />

      <RegionSection
        region="lumbar"
        profile={profile}
        years={years}
        yearly={yearly}
      />
      <RegionSection
        region="cervical"
        profile={profile}
        years={years}
        yearly={yearly}
      />

      <HowToRead />
    </article>
  );
}

function RegionSection({
  region,
  profile,
  years,
  yearly,
}: {
  region: "lumbar" | "cervical";
  profile: SurgeonProfile;
  years: number[];
  yearly: Map<number, YearlyRow>;
}) {
  const sum: RegionSummary = region === "lumbar" ? profile.multiyear_summary.lumbar : profile.multiyear_summary.cervical;
  const title = region === "lumbar" ? "Lumbar (low back)" : "Cervical (neck)";
  const ms = profile.multiyear_summary;
  // The exact pooled ratio from the two counts, rounded once for display.
  const ratio = ratioFromCounts(sum.decompression_only, sum.fusion) ?? sum.decomp_to_fusion_ratio;
  const missing = [sum.decompression_only === null ? "decompression" : null, sum.fusion === null ? "fusion" : null].filter(Boolean);
  const noRatioReason =
    ratio !== null
      ? null
      : sum.decompression_only !== null && sum.fusion === null
        ? `No ratio can be shown because CMS published no ${region} fusion count for this surgeon in any year. Each fusion code had fewer than 11 Medicare patients in each year, which could also mean none.${sum.decompression_only >= 15 ? ` In the search, this surgeon is listed as ${DECOMP_FOCUSED_LABEL}.` : ""}`
        : missing.length > 0
          ? `No ratio can be shown because CMS published no ${region} ${missing.join(" or ")} count for this surgeon in any year.`
          : "No ratio can be shown for this region.";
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
          <dt>Decompression-to-fusion ratio</dt>
          <dd>{formatRatio(ratio)}</dd>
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
      {noRatioReason ? <p>{noRatioReason}</p> : null}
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
              <th scope="col" className="num">Ratio</th>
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
                  ? { d: y.lumbar_decomp, f: y.lumbar_fusion, t: y.lumbar_total, ratio: y.lumbar_ratio, pct: y.lumbar_decomp_pct }
                  : { d: y.cervical_decomp, f: y.cervical_fusion, t: y.cervical_total, ratio: y.cervical_ratio, pct: y.cervical_decomp_pct };
              return (
                <tr key={year}>
                  <th scope="row">{year}</th>
                  <td className="num"><CountText value={r.d} /></td>
                  <td className="num"><CountText value={r.f} /></td>
                  <td className="num">{formatYearTotal(r.t)}</td>
                  <td className="num">{formatRatio(ratioFromCounts(r.d, r.f) ?? r.ratio)}</td>
                  <td className="num">{formatPercent(r.pct)}</td>
                  {region === "cervical" ? <td className="num"><CountText value={y.cervical_cdr} /></td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="hint">
        {SUPPRESSED_EXPLANATION} The ratio for a single year is N/A when either count is left out. &quot;Not published&quot; in the total column means CMS published neither count that year.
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
