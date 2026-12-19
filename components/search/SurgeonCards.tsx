import Link from "next/link";
import { PracticeBadge } from "@/components/PracticeBadge";
import {
  boundsCountText,
  cardBoundsNote,
  ratioDisplay,
  ratioQualifier,
  type Badge,
  type Bounds,
} from "@/lib/bounds";
import {
  formatAddress,
  formatDistance,
  formatPooledCount,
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

export function Tab2Card({
  row,
  bounds,
  badge,
  headingLevel,
}: {
  row: Tab2Row;
  bounds: Bounds;
  badge: Badge;
  headingLevel: 3 | 4;
}) {
  const H = headingLevel === 3 ? "h3" : "h4";
  const regionTitle = row.spine_region === "cervical" ? "Cervical" : "Lumbar";
  const display = ratioDisplay(bounds);
  const qualifier = ratioQualifier(display.kind);
  return (
    <li className="card" data-testid="result-row" data-group={row.result_group} data-badge={badge.kind}>
      <H className="card-heading">
        <Link className="card-name-link" href={`/surgeon/${row.npi}`}>
          {row.full_name}
        </Link>
      </H>
      {row.primary_specialty ? <p style={{ marginBottom: "0.25rem" }}>{row.primary_specialty}</p> : null}
      <PracticeBadge region={row.spine_region} bounds={bounds} badge={badge} testId="card-badge" />
      <dl className="facts">
        <Fact label="Distance">{formatDistance(row.distance_miles)}</Fact>
        <Fact label="Decompression-to-fusion ratio">
          <span data-testid="card-ratio">{display.text}</span>
          {qualifier ? <span className="fact-sub">({qualifier})</span> : null}
        </Fact>
        <Fact label={`${regionTitle} decompressions`}>{boundsCountText(bounds, "decomp")}</Fact>
        <Fact label={`${regionTitle} fusions`}>{boundsCountText(bounds, "fusion")}</Fact>
      </dl>
      <Contact row={row} />
      <p className="hint" style={{ marginTop: "0.5rem", marginBottom: 0 }} data-testid="coverage-note">
        {cardBoundsNote(bounds)}
      </p>
    </li>
  );
}

export function Tab3Card({
  row,
  bounds,
  badge,
}: {
  row: Tab3Row;
  bounds: Bounds;
  badge: Badge;
}) {
  const regionWord = row.spine_region === "cervical" ? "cervical" : "lumbar";
  const regionTitle = row.spine_region === "cervical" ? "Cervical" : "Lumbar";
  const display = ratioDisplay(bounds);
  const qualifier = ratioQualifier(display.kind);
  return (
    <li className="card" data-testid="result-row" data-volume={row.procedure_volume ?? ""} data-badge={badge.kind}>
      <h3 className="card-heading">
        <Link className="card-name-link" href={`/surgeon/${row.npi}`}>
          {row.full_name}
        </Link>
      </h3>
      {row.primary_specialty ? <p style={{ marginBottom: "0.25rem" }}>{row.primary_specialty}</p> : null}
      <PracticeBadge region={row.spine_region} bounds={bounds} badge={badge} testId="card-badge" />
      <dl className="facts">
        <Fact label="Distance">{formatDistance(row.distance_miles)}</Fact>
        <Fact label="Procedure count">{formatPooledCount(row.procedure_volume)}</Fact>
        <Fact label={`Overall ${regionWord} ratio`}>
          <span data-testid="card-ratio">{display.text}</span>
          {qualifier ? <span className="fact-sub">({qualifier})</span> : null}
        </Fact>
        <Fact label={`${regionTitle} decompressions`}>{boundsCountText(bounds, "decomp")}</Fact>
        <Fact label={`${regionTitle} fusions`}>{boundsCountText(bounds, "fusion")}</Fact>
      </dl>
      {regionWord === "cervical" ? (
        <p className="hint" style={{ marginBottom: "0.5rem" }}>
          Disc replacements are counted on their own. They are not part of the ratio or the decompression and fusion counts above.
        </p>
      ) : null}
      <Contact row={row} />
      <p className="hint" style={{ marginTop: "0.5rem", marginBottom: 0 }} data-testid="coverage-note">
        {cardBoundsNote(bounds)}
      </p>
    </li>
  );
}
