import {
  GUIDE_RULES,
  GUIDE_RULES_TITLE,
  GUIDE_SEARCH_TEXT,
  GUIDE_SEARCH_TITLE,
  GUIDE_SECOND_OPINION_TEXT,
  GUIDE_SECOND_OPINION_TITLE,
  HOME_GUIDE_LABEL,
} from "@/content/site";

/** The one homepage guide box, directly above the three search tabs (Dr. Ferree, December 23, 2026). */
export function HomeGuide() {
  return (
    <section className="callout callout-key home-guide no-print" aria-label={HOME_GUIDE_LABEL} data-testid="home-guide">
      <h2>{GUIDE_RULES_TITLE}</h2>
      <ol className="numbered">
        {GUIDE_RULES.map((rule) => (
          <li key={rule.key} data-testid={`guide-${rule.key}`}>
            <strong>{rule.heading}</strong> = {rule.body}
          </li>
        ))}
      </ol>
      <h2>{GUIDE_SEARCH_TITLE}</h2>
      <p data-testid="guide-search">{GUIDE_SEARCH_TEXT}</p>
      <h2>{GUIDE_SECOND_OPINION_TITLE}</h2>
      <p data-testid="guide-second-opinion">{GUIDE_SECOND_OPINION_TEXT}</p>
    </section>
  );
}
