import Link from "next/link";
import { PracticeBadge, TdrBadge } from "@/components/PracticeBadge";
import {
  CARD_BADGE_LABEL,
  CARD_COUNT_LABEL,
  CARD_COUNT_LOW_BACK,
  CARD_COUNT_NECK,
  CARD_PROFILE_LINK,
  CARD_PROFILE_LINK_NECK,
  NECK_BADGE_LABEL,
} from "@/content/profile";
import type { RegionBadge } from "@/lib/bounds";
import { formatPlace, formatPooledCount } from "@/lib/format";
import type { SurgeonRowBase, Tab3Row } from "@/lib/types";

/** A surgeon in a list of cards, with the badge of the region the list is about. */
export interface BadgedSurgeon<Row extends SurgeonRowBase = SurgeonRowBase> {
  row: Row;
  badge: RegionBadge;
  /** The card's Procedure Experience Count. */
  count: number | null;
}

/**
 * Every search card shows the same few lines (Dr. Ferree, December 23, 2026): name, specialty, city
 * and distance; the badge of the card's own region by name only, labelled "Surgical Judgment:" on low
 * back cards and "Cervical Decompression Badge:" on neck cards, which also have the disc replacement
 * badge where CMS published a count (December 24, 2026); one procedure count with what it counts; and a
 * link to the surgeon page, which has the fusion counts, ratios, hidden years, address and phone number.
 */
function SurgeonCard({
  surgeon: { row, badge, count },
  countText,
  headingLevel,
}: {
  surgeon: BadgedSurgeon;
  countText: string;
  headingLevel: 3 | 4;
}) {
  const H = headingLevel === 3 ? "h3" : "h4";
  const neck = badge.region === "cervical";
  const href = `/surgeon/${row.npi}`;
  const place = formatPlace(row);
  return (
    <li className="card" data-testid="result-row" data-badge={badge.badge.kind} data-count={count ?? ""}>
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
      <PracticeBadge value={badge} label={neck ? NECK_BADGE_LABEL : CARD_BADGE_LABEL} testId="card-badge" showSub={false} />
      <TdrBadge count={badge.tdr} />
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
          {neck ? <span className="card-profile-link-sub">{CARD_PROFILE_LINK_NECK}</span> : null}
        </span>
      </Link>
    </li>
  );
}

/**
 * A card on Surgical Judgment Near You. The count is the published decompressions without fusion of the
 * card's region. A neck surgeon listed for disc replacements alone has none, so the count reads "Not
 * published by CMS" and the disc replacement badge has the number (Dr. Ferree, December 24, 2026).
 */
export function NearYouCard({ surgeon }: { surgeon: BadgedSurgeon }) {
  return (
    <SurgeonCard
      surgeon={surgeon}
      countText={surgeon.badge.region === "cervical" ? CARD_COUNT_NECK : CARD_COUNT_LOW_BACK}
      headingLevel={4}
    />
  );
}

/** A card on Surgeons With High Procedure Counts: the published count of the chosen procedure. */
export function ProcedureCard({ surgeon, procedureLabel }: { surgeon: BadgedSurgeon<Tab3Row>; procedureLabel: string }) {
  return <SurgeonCard surgeon={surgeon} countText={procedureLabel} headingLevel={3} />;
}
