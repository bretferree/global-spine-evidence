import { HOW_TO_READ_FOOTNOTE, HOW_TO_READ_ITEMS, HOW_TO_READ_TITLE } from "@/content/how-to-read";

export function HowToRead({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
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
      <p className="hint" style={{ marginBottom: 0 }}>
        {HOW_TO_READ_FOOTNOTE}
      </p>
    </aside>
  );
}
