import { HOW_TO_USE_ITEMS, HOW_TO_USE_TITLE } from "@/content/site";

/** The homepage guide directly above the three search tabs: which tab to pick (Dr. Ferree, December 19, 2026). */
export function HowToUse() {
  return (
    <section className="callout how-to-use no-print" aria-labelledby="how-to-use-title" data-testid="how-to-use">
      <h2 id="how-to-use-title" style={{ marginTop: 0 }}>
        {HOW_TO_USE_TITLE}
      </h2>
      <ul className="bullets" style={{ marginBottom: 0 }}>
        {HOW_TO_USE_ITEMS.map((item) => (
          <li key={item.tab} className="mb-3" data-testid={`how-to-use-${item.tab}`}>
            <strong>{item.heading}:</strong> {item.body}
          </li>
        ))}
      </ul>
    </section>
  );
}
