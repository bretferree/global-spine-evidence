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
import type { NeckEntry } from "@/lib/search-build";
import type { SurgeonRowBase, Tab2Row, Tab3Row } from "@/lib/types";
import { LOW_BACK_BADGE_LABEL, NECK_CDR_LABEL, NECK_COMBINED_LABEL, NECK_PCF_LABEL } from "@/content/profile";

/** A surgeon's low back bounds and badge, shown on neck cards (December 20, 2026). */
export interface LowBack {
  bounds: Bounds;
  badge: Badge;
}

/**
 * The surgeon's low back badge on a neck card, after the label "Low Back Practice Pattern:": the
 * badge name only, without the sub-label the profile page and the low back cards show under it,
 * so its low back ratio text is not confused with the card's neck ratio (Dr. Ferree, December 20, 2026).
 */
function LowBackBadge({ lowBack }: { lowBack: LowBack }) {
  return (
    <PracticeBadge
      region="lumbar"
      bounds={lowBack.bounds}
      badge={lowBack.badge}
      label={LOW_BACK_BADGE_LABEL}
      testId="card-badge"
      showSub={false}
    />
  );
}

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

/**
 * A Tab 3 card. A low back procedure shows the surgeon's low back badge, as before; a neck
 * procedure shows no neck badge (December 19, 2026) but the surgeon's low back badge, labelled
 * "Low Back Practice Pattern:", badge name only (Dr. Ferree, December 20, 2026).
 */
export function Tab3Card({
  row,
  bounds,
  badge,
  lowBack,
}: {
  row: Tab3Row;
  bounds: Bounds;
  badge?: Badge;
  lowBack?: LowBack;
}) {
  const regionWord = row.spine_region === "cervical" ? "cervical" : "lumbar";
  const regionTitle = row.spine_region === "cervical" ? "Cervical" : "Lumbar";
  const display = ratioDisplay(bounds);
  const qualifier = ratioQualifier(display.kind);
  return (
    <li className="card" data-testid="result-row" data-volume={row.procedure_volume ?? ""} data-badge={badge?.kind ?? lowBack?.badge.kind ?? ""}>
      <h3 className="card-heading">
        <Link className="card-name-link" href={`/surgeon/${row.npi}`}>
          {row.full_name}
        </Link>
      </h3>
      {row.primary_specialty ? <p style={{ marginBottom: "0.25rem" }}>{row.primary_specialty}</p> : null}
      {badge ? (
        <PracticeBadge region={row.spine_region} bounds={bounds} badge={badge} testId="card-badge" />
      ) : lowBack ? (
        <LowBackBadge lowBack={lowBack} />
      ) : null}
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

const neckCount = (n: number | null) => (n === null ? "Not published by CMS" : n.toLocaleString("en-US"));

/**
 * A neck card on Find Motion-Preserving Surgeons Near You (December 19, 2026): no neck practice
 * pattern badge but the surgeon's low back badge, labelled "Low Back Practice Pattern:", badge name
 * only (December 20, 2026); the published posterior cervical decompression and cervical disc replacement counts and
 * their sum, which sets the order, then the cervical ratio and fusion count as on the surgeon page.
 */
export function NeckCard({
  entry,
  bounds,
  lowBack,
  headingLevel,
}: {
  entry: NeckEntry;
  bounds: Bounds;
  lowBack: LowBack;
  headingLevel: 3 | 4;
}) {
  const { row } = entry;
  const H = headingLevel === 3 ? "h3" : "h4";
  const display = ratioDisplay(bounds);
  const qualifier = ratioQualifier(display.kind);
  return (
    <li className="card" data-testid="result-row" data-combined={entry.combined} data-badge={lowBack.badge.kind}>
      <H className="card-heading">
        <Link className="card-name-link" href={`/surgeon/${row.npi}`}>
          {row.full_name}
        </Link>
      </H>
      {row.primary_specialty ? <p style={{ marginBottom: "0.25rem" }}>{row.primary_specialty}</p> : null}
      <LowBackBadge lowBack={lowBack} />
      <dl className="facts">
        <Fact label="Distance">{formatDistance(row.distance_miles)}</Fact>
        <Fact label={NECK_PCF_LABEL}>
          <span data-testid="card-pcf">{neckCount(entry.pcf)}</span>
        </Fact>
        <Fact label={NECK_CDR_LABEL}>
          <span data-testid="card-cdr">{neckCount(entry.cdr)}</span>
        </Fact>
        <Fact label={NECK_COMBINED_LABEL}>
          <span data-testid="card-combined">{entry.combined.toLocaleString("en-US")}</span>
        </Fact>
        <Fact label="Cervical decompression-to-fusion ratio">
          <span data-testid="card-ratio">{display.text}</span>
          {qualifier ? <span className="fact-sub">({qualifier})</span> : null}
        </Fact>
        <Fact label="Cervical fusions">{boundsCountText(bounds, "fusion")}</Fact>
      </dl>
      <Contact row={row} />
      <p className="hint" style={{ marginTop: "0.5rem", marginBottom: 0 }} data-testid="coverage-note">
        {cardBoundsNote(bounds)}
      </p>
    </li>
  );
}
