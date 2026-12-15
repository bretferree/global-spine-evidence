import Link from "next/link";
import {
  DECOMP_FOCUSED_SHORT,
} from "@/content/site";
import {
  coverageNote,
  formatAddress,
  formatDistance,
  formatPercent,
  formatPooledCount,
  formatRatio,
  ratioFromCounts,
  telHref,
} from "@/lib/format";
import type { RegionYears, SurgeonRowBase, Tab2Row, Tab3Row } from "@/lib/types";

function Contact({ row }: { row: SurgeonRowBase }) {
  const tel = telHref(row.phone);
  const address = formatAddress(row);
  return (
    <>
      {row.facility_name ? <p style={{ marginBottom: "0.25rem" }}>{row.facility_name}</p> : null}
      {address ? <p style={{ marginBottom: "0.25rem" }}>{address}</p> : null}
      <p style={{ marginBottom: "0.25rem" }}>
        Phone:{" "}
        {row.phone ? tel ? <a href={tel}>{row.phone}</a> : row.phone : "not listed"}
      </p>
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function Tab2Card({ row, headingLevel, years }: { row: Tab2Row; headingLevel: 3 | 4; years?: RegionYears | null }) {
  const H = headingLevel === 3 ? "h3" : "h4";
  const focused = row.result_group === "decompression_focused";
  const regionWord = row.spine_region === "cervical" ? "Cervical" : "Lumbar";
  // The exact pooled ratio from the two counts, rounded once for display.
  const ratio = ratioFromCounts(row.decomp_volume, row.fusion_volume) ?? row.multiyear_ratio;
  return (
    <li className="card" data-testid="result-row" data-group={row.result_group}>
      <H style={{ marginTop: 0 }}>
        <Link href={`/surgeon/${row.npi}`}>{row.full_name}</Link>
      </H>
      {row.primary_specialty ? <p style={{ marginBottom: "0.25rem" }}>{row.primary_specialty}</p> : null}
      <dl className="facts">
        <Fact label="Distance">{formatDistance(row.distance_miles)}</Fact>
        <Fact label="Decompression-to-fusion ratio">{focused ? DECOMP_FOCUSED_SHORT : formatRatio(ratio)}</Fact>
        <Fact label="Decompression only">{formatPercent(row.decomp_pct)}</Fact>
        <Fact label={`${regionWord} decompressions`}>{formatPooledCount(row.decomp_volume)}</Fact>
        <Fact label={`${regionWord} fusions`}>{formatPooledCount(row.fusion_volume)}</Fact>
        <Fact label="Published total">{formatPooledCount(row.total_volume)}</Fact>
      </dl>
      <Contact row={row} />
      <p className="hint" style={{ marginTop: "0.5rem", marginBottom: 0 }} data-testid="coverage-note">
        {coverageNote({
          years_min: row.years_min,
          years_max: row.years_max,
          decomp_years_reported: row.decomp_years_reported,
          fusion_years_reported: row.fusion_years_reported,
          decomp_years: years?.decomp_years,
          fusion_years: years?.fusion_years,
        })}
      </p>
    </li>
  );
}

function noRatioText(region: string, years: RegionYears | null | undefined): string {
  if (years) {
    const parts = [years.decomp_total == null ? "decompression" : null, years.fusion_total == null ? "fusion" : null].filter(Boolean);
    if (parts.length > 0) return `The ratio is N/A because CMS published no ${region} ${parts.join(" or ")} count for this surgeon in any year.`;
  }
  return `The ratio is N/A because CMS published no count in any year for one of its two parts.`;
}

export function Tab3Card({ row, years }: { row: Tab3Row; years?: RegionYears | null }) {
  const regionWord = row.spine_region === "cervical" ? "cervical" : "lumbar";
  // The exact pooled ratio from the two counts when they are known, rounded once for display.
  const ratio = years ? ratioFromCounts(years.decomp_total, years.fusion_total) : row.overall_ratio;
  return (
    <li className="card" data-testid="result-row" data-volume={row.procedure_volume ?? ""}>
      <h3 style={{ marginTop: 0 }}>
        <Link href={`/surgeon/${row.npi}`}>{row.full_name}</Link>
      </h3>
      {row.primary_specialty ? <p style={{ marginBottom: "0.25rem" }}>{row.primary_specialty}</p> : null}
      <dl className="facts">
        <Fact label="Distance">{formatDistance(row.distance_miles)}</Fact>
        <Fact label="Procedure count">{formatPooledCount(row.procedure_volume)}</Fact>
        <Fact label={`Overall ${regionWord} ratio`}>{formatRatio(ratio)}</Fact>
        <Fact label="Decompression only">{formatPercent(row.overall_decomp_pct)}</Fact>
        <Fact label={`Published ${regionWord} decompressions and fusions`}>{formatPooledCount(row.overall_region_total)}</Fact>
      </dl>
      {ratio === null ? (
        <p className="hint" style={{ marginBottom: "0.5rem" }}>
          {noRatioText(regionWord, years)}
        </p>
      ) : null}
      {regionWord === "cervical" ? (
        <p className="hint" style={{ marginBottom: "0.5rem" }}>
          Disc replacements are counted on their own. They are not part of the ratio or the published total.
        </p>
      ) : null}
      <Contact row={row} />
      <p className="hint" style={{ marginTop: "0.5rem", marginBottom: 0 }} data-testid="coverage-note">
        {coverageNote({
          years_min: row.years_min,
          years_max: row.years_max,
          decomp_years_reported: row.overall_decomp_years_reported,
          fusion_years_reported: row.overall_fusion_years_reported,
          decomp_years: years?.decomp_years,
          fusion_years: years?.fusion_years,
        })}
      </p>
    </li>
  );
}
