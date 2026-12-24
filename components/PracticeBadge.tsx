import { BADGE_COLOURS, REGION_BADGE_TITLES, REGION_TITLES, TDR_BADGE_LABEL, TDR_BADGE_UNIT } from "@/content/profile";
import type { RegionBadge } from "@/lib/bounds";

/**
 * One region's practice pattern badge: colour dot, screen-reader colour label, badge title
 * and sub-label. Shared between the surgeon profile page and both search tabs, so a card shows
 * the same badge as the surgeon's profile page. `label` replaces the region name on its first line,
 * and `showSub={false}` leaves out the sub-label under the badge name: every search card has its own
 * label and shows the badge name only (Dr. Ferree, December 23, 2026).
 */
export function PracticeBadge({
  value: { region, badge },
  testId,
  label,
  showSub = true,
}: {
  value: RegionBadge;
  testId?: string;
  label?: string;
  showSub?: boolean;
}) {
  return (
    <div className={`badge badge-${badge.kind}`} data-testid={testId ?? `${region}-badge`} data-badge={badge.kind} data-badge-region={region}>
      <span className="badge-region">{label ?? REGION_TITLES[region]}</span>
      <span className="badge-title">
        <span className="badge-dot" aria-hidden="true" />
        <span className="sr-only">{BADGE_COLOURS[badge.kind]} badge: </span>
        {REGION_BADGE_TITLES[region][badge.kind]}
      </span>
      {showSub ? <span className="badge-sub">{badge.sublabel}</span> : null}
    </div>
  );
}

/**
 * The separate informational badge with the published cervical disc replacement count (22856), for the
 * surgeons who have one (Dr. Ferree, December 24, 2026). It has no rating colour and no dot.
 */
export function TdrBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <div className="badge badge-tdr" data-testid="tdr-badge">
      <span className="badge-region">{TDR_BADGE_LABEL}</span>{" "}
      <span className="badge-title">
        {count.toLocaleString("en-US")} {TDR_BADGE_UNIT}
      </span>
    </div>
  );
}
