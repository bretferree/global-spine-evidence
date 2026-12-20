import { SKILL_JUDGMENT_ITEMS, SKILL_JUDGMENT_TITLE } from "@/content/site";

/**
 * The homepage box on technical skill and surgical judgment, directly between the subheadline and
 * the "How to Use This Site" box (Dr. Ferree, December 20, 2026).
 */
export function SkillJudgment() {
  return (
    <section className="callout callout-key no-print" aria-labelledby="skill-judgment-title" data-testid="skill-judgment">
      <h2 id="skill-judgment-title" style={{ marginTop: 0 }}>
        {SKILL_JUDGMENT_TITLE}
      </h2>
      <ul className="bullets" style={{ marginBottom: 0 }}>
        {SKILL_JUDGMENT_ITEMS.map((item) => (
          <li key={item.key} className="mb-3" data-testid={`skill-judgment-${item.key}`}>
            <strong>{item.heading}:</strong> {item.body}
          </li>
        ))}
      </ul>
    </section>
  );
}
