import Link from "next/link";
import { PracticeBadge } from "@/components/PracticeBadge";
import {
  CARD_BADGE_LABEL,
  CARD_COUNT_LABEL,
  CARD_COUNT_LOW_BACK,
  CARD_COUNT_NECK,
  CARD_PROFILE_LINK,
  LOW_BACK_BADGE_LABEL,
} from "@/content/profile";
import type { Badge, Bounds } from "@/lib/bounds";
import { formatPlace, formatPooledCount } from "@/lib/format";
import type { NeckEntry } from "@/lib/search-build";
import type { SurgeonRowBase, Tab2Row, Tab3Row } from "@/lib/types";

/** A surgeon's low back bounds and badge, the badge on every card. */
export interface LowBack {
  bounds: Bounds;
  badge: Badge;
}

/**
 * Every search card shows the same few lines (Dr. Ferree, December 23, 2026): name, specialty, city
 * and distance; the low back badge by name only, labelled "Surgical Judgment:" on low back cards and
 * "Low Back Surgical Judgment:" on neck cards; one procedure count with what it counts; and a link to
 * the surgeon page, which has the fusion counts, ratios, hidden years, address and phone number.
 */
function SurgeonCard({
  row,
  lowBack,
  neck,
  count,
  countText,
  headingLevel,
  data,
}: {
  row: SurgeonRowBase;
  lowBack: LowBack;
  neck: boolean;
  count: number | null;
  countText: string;
  headingLevel: 3 | 4;
  data?: Record<`data-${string}`, string | number>;
}) {
  const H = headingLevel === 3 ? "h3" : "h4";
  const href = `/surgeon/${row.npi}`;
  const place = formatPlace(row);
  return (
    <li className="card" data-testid="result-row" data-badge={lowBack.badge.kind} {...data}>
      <H className="card-heading">
        <Link className="card-name-link" href={href}>
          {row.full_name}
        </Link>
      </H>
      {row.primary_specialty ? <p className="card-line">{row.primary_specialty}</p> : null}
      {place ? (
        <p className="card-line" data-testid="card-place">
          {place}
        </p>
      ) : null}
      <PracticeBadge
        region="lumbar"
        bounds={lowBack.bounds}
        badge={lowBack.badge}
        label={neck ? LOW_BACK_BADGE_LABEL : CARD_BADGE_LABEL}
        testId="card-badge"
        showSub={false}
      />
      <dl className="card-count">
        <dt>{CARD_COUNT_LABEL}</dt>
        <dd>
          <span className="card-count-number" data-testid="card-count">
            {formatPooledCount(count)}
          </span>
          <span className="fact-sub">{countText}</span>
        </dd>
      </dl>
      <Link className="card-profile-link" href={href} data-testid="card-profile-link">
        <span>
          {CARD_PROFILE_LINK}
          <span className="sr-only"> for {row.full_name}</span> <span aria-hidden="true">→</span>
        </span>
      </Link>
    </li>
  );
}

/** A low back card on Surgical Judgment Near You: the published low back decompression count. */
export function Tab2Card({ row, lowBack, headingLevel }: { row: Tab2Row; lowBack: LowBack; headingLevel: 3 | 4 }) {
  return (
    <SurgeonCard
      row={row}
      lowBack={lowBack}
      neck={false}
      count={row.decomp_volume}
      countText={CARD_COUNT_LOW_BACK}
      headingLevel={headingLevel}
      data={{ "data-group": row.result_group }}
    />
  );
}

/** A card on Surgeons With High Procedure Counts: the published count of the chosen procedure. */
export function Tab3Card({ row, lowBack, procedureLabel }: { row: Tab3Row; lowBack: LowBack; procedureLabel: string }) {
  return (
    <SurgeonCard
      row={row}
      lowBack={lowBack}
      neck={row.spine_region === "cervical"}
      count={row.procedure_volume}
      countText={procedureLabel}
      headingLevel={3}
      data={{ "data-volume": row.procedure_volume ?? "" }}
    />
  );
}

/**
 * A neck card on Surgical Judgment Near You: the published posterior cervical decompression and
 * cervical disc replacement counts added together, which also sets the order of the list.
 */
export function NeckCard({ entry, lowBack }: { entry: NeckEntry; lowBack: LowBack }) {
  return (
    <SurgeonCard
      row={entry.row}
      lowBack={lowBack}
      neck
      count={entry.combined}
      countText={CARD_COUNT_NECK}
      headingLevel={3}
      data={{ "data-combined": entry.combined }}
    />
  );
}
