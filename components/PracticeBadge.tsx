import { BADGE_COLOURS, BADGE_TITLES, REGION_TITLES } from "@/content/profile";
import { practiceBadge, type Badge, type Bounds, type Region } from "@/lib/bounds";

/**
 * One region's practice pattern badge: colour dot, screen-reader colour label, badge title
 * and sub-label. Shared between the surgeon profile page and both search tabs so every card
 * displays the exact same badge as the surgeon's profile page. `label` replaces the region name
 * on its first line (the neck cards' "Low Back Practice Pattern:", December 20, 2026).
 * `showSub={false}` leaves out the sub-label under the badge name: the neck cards show the badge
 * name only, so the low back ratio text is not confused with the neck ratio further down the card
 * (Dr. Ferree, December 20, 2026).
 */
export function PracticeBadge({
  region,
  bounds,
  badge: precomputed,
  as = "div",
  testId,
  label,
  showSub = true,
}: {
  region: Region;
  bounds: Bounds;
  badge?: Badge;
  as?: "li" | "div";
  testId?: string;
  label?: string;
  showSub?: boolean;
}) {
  const badge = precomputed ?? practiceBadge(bounds);
  const Tag = as;
  const className = as === "li" ? `badge badge-${badge.kind}` : `badge badge-card badge-${badge.kind}`;
  return (
    <Tag className={className} data-testid={testId ?? `${region}-badge`} data-badge={badge.kind} data-badge-region={region}>
      <span className="badge-region">{label ?? REGION_TITLES[region]}</span>
      <span className="badge-title">
        <span className="badge-dot" aria-hidden="true" />
        <span className="sr-only">{BADGE_COLOURS[badge.kind]} badge: </span>
        {BADGE_TITLES[badge.kind]}
      </span>
      {showSub ? <span className="badge-sub">{badge.sublabel}</span> : null}
    </Tag>
  );
}
