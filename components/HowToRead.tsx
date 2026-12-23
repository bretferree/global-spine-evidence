import {
  BADGE_LEGEND_ITEMS,
  BADGE_LEGEND_LEAD,
  BADGE_LEGEND_TITLE,
  BADGE_RULES,
  BADGE_RULES_LEAD,
  BADGE_RULES_TITLE,
  HOW_TO_READ_FOOTNOTE,
  HOW_TO_READ_ITEMS,
  HOW_TO_READ_TITLE,
} from "@/content/how-to-read";
import { BADGE_TITLES } from "@/content/profile";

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
        <ul className="legend-list">
          {BADGE_LEGEND_ITEMS.map((item) => (
            <li key={item.colour} className={`legend-item badge-${item.kinds[0]}`} data-testid={`legend-${item.colour.toLowerCase()}`}>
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
      </section>
      <section aria-labelledby="badge-rules-title" data-testid="badge-rules">
        <h3 id="badge-rules-title">{BADGE_RULES_TITLE}</h3>
        <p>{BADGE_RULES_LEAD}</p>
        <ol className="numbered">
          {BADGE_RULES.map((rule) => (
            <li key={rule.kind} className="mb-3">
              <strong>{BADGE_TITLES[rule.kind]}:</strong> {rule.text}
            </li>
          ))}
        </ol>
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
