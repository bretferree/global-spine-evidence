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
  formatTotal,
  telHref,
} from "@/lib/format";
import type { SurgeonRowBase, Tab2Row, Tab3Row } from "@/lib/types";

function Contact({ row }: { row: SurgeonRowBase }) {
  const tel = telHref(row.phone);
  const address = formatAddress(row);
  return (
    <>
      {row.facility_name ? <p style={{ marginBottom: "0.25rem" }}>{row.facility_name}</p> : null}
      {address ? <p style={{ marginBottom: "0.25rem" }}>{address}</p> : null}
      {row.phone ? (
        <p style={{ marginBottom: "0.25rem" }}>
          Phone:{" "}
          {tel ? <a href={tel}>{row.phone}</a> : row.phone}
        </p>
      ) : null}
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

export function Tab2Card({ row, headingLevel }: { row: Tab2Row; headingLevel: 3 | 4 }) {
  const H = headingLevel === 3 ? "h3" : "h4";
  const focused = row.result_group === "decompression_focused";
  const regionWord = row.spine_region === "cervical" ? "cervical" : "lumbar";
  return (
    <li className="card" data-testid="result-row" data-group={row.result_group}>
      <H style={{ marginTop: 0 }}>
        <Link href={`/surgeon/${row.npi}`}>{row.full_name}</Link>
      </H>
      {row.primary_specialty ? <p style={{ marginBottom: "0.25rem" }}>{row.primary_specialty}</p> : null}
      <dl className="facts">
        <Fact label="Distance">{formatDistance(row.distance_miles)}</Fact>
        <Fact label="Decompression-to-fusion ratio">{focused ? DECOMP_FOCUSED_SHORT : formatRatio(row.multiyear_ratio)}</Fact>
        <Fact label="Decompression only">{formatPercent(row.decomp_pct)}</Fact>
        <Fact label={`${regionWord === "lumbar" ? "Lumbar" : "Cervical"} decompressions`}>{formatPooledCount(row.decomp_volume)}</Fact>
        <Fact label={`${regionWord === "lumbar" ? "Lumbar" : "Cervical"} fusions`}>{formatPooledCount(row.fusion_volume)}</Fact>
        <Fact label="Total">{formatTotal(row.total_volume)}</Fact>
      </dl>
      <Contact row={row} />
      <p className="hint" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
        {coverageNote(row)}
      </p>
    </li>
  );
}

export function Tab3Card({ row }: { row: Tab3Row }) {
  const regionWord = row.spine_region === "cervical" ? "Cervical" : "Lumbar";
  const ratioText = row.overall_ratio === null ? "N/A" : formatRatio(row.overall_ratio);
  return (
    <li className="card" data-testid="result-row" data-volume={row.procedure_volume ?? ""}>
      <h3 style={{ marginTop: 0 }}>
        <Link href={`/surgeon/${row.npi}`}>{row.full_name}</Link>
      </h3>
      {row.primary_specialty ? <p style={{ marginBottom: "0.25rem" }}>{row.primary_specialty}</p> : null}
      <dl className="facts">
        <Fact label="Distance">{formatDistance(row.distance_miles)}</Fact>
        <Fact label="Procedure count">{formatPooledCount(row.procedure_volume)}</Fact>
        <Fact label={`Overall ${regionWord.toLowerCase()} ratio`}>{ratioText}</Fact>
        <Fact label="Decompression only">{formatPercent(row.overall_decomp_pct)}</Fact>
        <Fact label={`All ${regionWord.toLowerCase()} primary surgeries`}>{formatTotal(row.overall_region_total)}</Fact>
      </dl>
      {row.overall_ratio === null ? (
        <p className="hint" style={{ marginBottom: "0.5rem" }}>
          The ratio is N/A because CMS hides a count under 11 patients.
        </p>
      ) : null}
      <Contact row={row} />
      <p className="hint" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
        {coverageNote({
          years_min: row.years_min,
          years_max: row.years_max,
          decomp_years_reported: row.overall_decomp_years_reported,
          fusion_years_reported: row.overall_fusion_years_reported,
        })}
      </p>
    </li>
  );
}
