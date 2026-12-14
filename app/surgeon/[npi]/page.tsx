import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HowToRead } from "@/components/HowToRead";
import { PrintButton } from "@/components/PrintButton";
import { DECOMP_FOCUSED_LABEL, SUPPRESSED_EXPLANATION } from "@/content/site";
import { getDataCoverage, getSurgeonProfile } from "@/lib/data";
import {
  NOT_AVAILABLE,
  coverageNote,
  formatAddress,
  formatCount,
  formatPooledCount,
  formatPercent,
  formatRatio,
  formatTotal,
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
  const profile = await getSurgeonProfile(npi);
  if (!profile) notFound();

  const coverage = await getDataCoverage();
  const years = coverage && coverage.years_included.length > 0 ? [...coverage.years_included].sort((a, b) => a - b) : [2019, 2020, 2021, 2022, 2023, 2024];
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
      {s.phone ? (
        <p>
          Phone: {tel ? <a href={tel}>{s.phone}</a> : s.phone}
        </p>
      ) : null}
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
  const noRatioReason =
    sum.decomp_to_fusion_ratio === null && sum.decompression_only !== null && sum.fusion === null
      ? `No ratio can be shown because CMS hid every fusion count.${sum.decompression_only >= 15 ? ` In the search, this surgeon is listed as ${DECOMP_FOCUSED_LABEL}.` : ""}`
      : sum.decomp_to_fusion_ratio === null
        ? "No ratio can be shown because a count is hidden or missing."
        : null;

  const headingId = `${region}-heading`;
  const tableId = `${region}-year-table`;

  return (
    <section aria-labelledby={headingId} data-testid={`${region}-section`}>
      <h2 id={headingId}>{title}</h2>
      <h3>Multi-Year Combined Summary</h3>
      <dl className="facts">
        <div>
          <dt>Total Primary Surgeries</dt>
          <dd>{formatTotal(sum.total_primary_surgeries)}</dd>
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
          <dd>{formatRatio(sum.decomp_to_fusion_ratio)}</dd>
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
      <p className="hint">
        Total Primary Surgeries is Decompression-Only plus Surgeries Including a Fusion, using the counts CMS published.{" "}
        {coverageNote({
          years_min: ms.years_min,
          years_max: ms.years_max,
          decomp_years_reported: sum.decomp_years_reported,
          fusion_years_reported: sum.fusion_years_reported,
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
              <th scope="col" className="num">Total</th>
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
                  <td className="num">{formatCount(r.d)}</td>
                  <td className="num">{formatCount(r.f)}</td>
                  <td className="num">{formatTotal(r.t)}</td>
                  <td className="num">{r.ratio === null ? NOT_AVAILABLE : formatRatio(r.ratio)}</td>
                  <td className="num">{formatPercent(r.pct)}</td>
                  {region === "cervical" ? <td className="num">{formatCount(y.cervical_cdr)}</td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="hint">
        {SUPPRESSED_EXPLANATION} The ratio for a single year is N/A when either count is hidden.
      </p>
    </section>
  );
}
