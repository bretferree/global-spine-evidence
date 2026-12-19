import {
  BADGE_LEGEND_ITEMS,
  BADGE_LEGEND_LEAD,
  BADGE_LEGEND_TITLE,
  HOW_TO_READ_FOOTNOTE,
  HOW_TO_READ_ITEMS,
  HOW_TO_READ_TITLE,
} from "@/content/how-to-read";

export function HowToRead({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const Sub = headingLevel === 2 ? "h3" : "h4";
  return (
    <aside className="callout no-print" aria-labelledby="how-to-read-title" data-testid="how-to-read">
      <H id="how-to-read-title" style={{ marginTop: 0 }}>
        {HOW_TO_READ_TITLE}
      </H>
      <ul className="bullets">
        {HOW_TO_READ_ITEMS.map((item) => (
          <li key={item.heading} className="mb-3">
            <strong>{item.heading}.</strong> {item.body}
          </li>
        ))}
      </ul>
      <section aria-labelledby="badge-legend-title" data-testid="badge-legend">
        <Sub id="badge-legend-title">{BADGE_LEGEND_TITLE}</Sub>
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
      <p className="hint" style={{ marginBottom: 0 }}>
        {HOW_TO_READ_FOOTNOTE}
      </p>
    </aside>
  );
}
