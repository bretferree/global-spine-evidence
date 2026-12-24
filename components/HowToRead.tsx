import {
  BADGE_LEGEND_ITEMS,
  BADGE_LEGEND_LEAD,
  BADGE_LEGEND_TITLE,
  BADGE_REGION_HEADINGS,
  BADGE_RULES,
  BADGE_RULES_LEAD,
  BADGE_RULES_TITLE,
  HOW_TO_READ_FOOTNOTE,
  HOW_TO_READ_ITEMS,
  HOW_TO_READ_TITLE,
  NECK_BADGE_LEGEND_ITEMS,
  NECK_BADGE_LEGEND_LEAD,
  NECK_BADGE_RULES,
  NECK_BADGE_RULES_LEAD,
  TDR_LEGEND_TEXT,
  TDR_LEGEND_TITLE,
  type BadgeLegendItem,
} from "@/content/how-to-read";
import { REGION_BADGE_TITLES, type BadgeKind } from "@/content/profile";
import type { Region } from "@/lib/bounds";

/** One region's lines of the color badge legend. */
function LegendList({ region, items }: { region: Region; items: ReadonlyArray<BadgeLegendItem> }) {
  return (
    <ul className="legend-list" data-testid={`legend-${region}`}>
      {items.map((item) => (
        <li key={item.colour} className={`legend-item badge-${item.kinds[0]}`} data-testid={`legend-${region}-${item.colour.toLowerCase()}`}>
          <span className="badge-dot" aria-hidden="true" />
          <span>
            <strong>
              {/* Dr. Ferree's lines keep his own dash; the house-drafted gray line uses a colon. */}
              {item.fromClient ? `${item.colour} — ${item.title}:` : `${item.colour}: ${item.title}.`}
            </strong>{" "}
            {item.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One region's exact rules, in the order lib/bounds.ts applies them. */
function RuleList({ region, rules }: { region: Region; rules: ReadonlyArray<{ kind: BadgeKind; text: string }> }) {
  return (
    <ol className="numbered" data-testid={`rules-${region}`}>
      {rules.map((rule) => (
        <li key={rule.kind} className="mb-3">
          <strong>{REGION_BADGE_TITLES[region][rule.kind]}:</strong> {rule.text}
        </li>
      ))}
    </ol>
  );
}

/**
 * How We Calculate Surgical Judgment & Medicare Counts. On the homepage tabs (`collapsible`) the
 * heading is a button that opens the text, closed at first; it is plain HTML, so it also works with
 * scripts off. On a surgeon page everything is shown (Dr. Ferree, December 23, 2026).
 */
export function HowToRead({ collapsible = false }: { collapsible?: boolean }) {
  const body = (
    <>
      <ul className="bullets">
        {HOW_TO_READ_ITEMS.map((item) => (
          <li key={item.heading} className="mb-3">
            <strong>{item.heading}.</strong> {item.body}
          </li>
        ))}
      </ul>
      <section aria-labelledby="badge-legend-title" data-testid="badge-legend">
        <h3 id="badge-legend-title">{BADGE_LEGEND_TITLE}</h3>
        <p>{BADGE_LEGEND_LEAD}</p>
        <h4>{BADGE_REGION_HEADINGS.lumbar}</h4>
        <LegendList region="lumbar" items={BADGE_LEGEND_ITEMS} />
        <h4>{BADGE_REGION_HEADINGS.cervical}</h4>
        <p>{NECK_BADGE_LEGEND_LEAD}</p>
        <LegendList region="cervical" items={NECK_BADGE_LEGEND_ITEMS} />
        <p className="legend-item badge-tdr" data-testid="legend-tdr">
          <span>
            <strong>{TDR_LEGEND_TITLE}.</strong> {TDR_LEGEND_TEXT}
          </span>
        </p>
      </section>
      <section aria-labelledby="badge-rules-title" data-testid="badge-rules">
        <h3 id="badge-rules-title">{BADGE_RULES_TITLE}</h3>
        <h4>{BADGE_REGION_HEADINGS.lumbar}</h4>
        <p>{BADGE_RULES_LEAD}</p>
        <RuleList region="lumbar" rules={BADGE_RULES} />
        <h4>{BADGE_REGION_HEADINGS.cervical}</h4>
        <p>{NECK_BADGE_RULES_LEAD}</p>
        <RuleList region="cervical" rules={NECK_BADGE_RULES} />
      </section>
      <p className="hint" style={{ marginBottom: 0 }}>
        {HOW_TO_READ_FOOTNOTE}
      </p>
    </>
  );
  const heading = (
    <h2 id="how-to-read-title" style={{ marginTop: 0 }}>
      {HOW_TO_READ_TITLE}
    </h2>
  );
  return (
    <aside className="callout no-print" aria-labelledby="how-to-read-title" data-testid="how-to-read">
      {collapsible ? (
        <details className="how-toggle">
          <summary>{heading}</summary>
          <div className="how-toggle-body">{body}</div>
        </details>
      ) : (
        <>
          {heading}
          {body}
        </>
      )}
    </aside>
  );
}
