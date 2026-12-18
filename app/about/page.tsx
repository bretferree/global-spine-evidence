import type { Metadata } from "next";
import {
  ABOUT_ADVISORY_PARAGRAPHS,
  ABOUT_ADVISORY_TITLE,
  ABOUT_INDEPENDENCE_ITEMS,
  ABOUT_INDEPENDENCE_TITLE,
  ABOUT_INTRO,
  ABOUT_LINKEDIN,
  ABOUT_METHODOLOGY_ITEMS,
  ABOUT_METHODOLOGY_TITLE,
  ABOUT_MISSION_CONTEXT,
  ABOUT_MISSION_ITEMS,
  ABOUT_MISSION_TITLE,
  ABOUT_TITLE,
  ABOUT_YOUTUBE,
  type LabelledParagraph,
} from "@/content/about";

export const metadata: Metadata = { title: ABOUT_TITLE };

function Labelled({ items }: { items: readonly LabelledParagraph[] }) {
  return (
    <>
      {items.map((item) => (
        <p key={item.label}>
          <strong>{item.label}:</strong> {item.body}
        </p>
      ))}
    </>
  );
}

export default function AboutPage() {
  return (
    <>
      <h1>{ABOUT_TITLE}</h1>
      <p>{ABOUT_INTRO}</p>

      <section aria-labelledby="about-mission" data-testid="about-mission">
        <h2 id="about-mission">{ABOUT_MISSION_TITLE}</h2>
        <Labelled items={ABOUT_MISSION_ITEMS} />
        <p>{ABOUT_MISSION_CONTEXT}</p>
      </section>

      <section aria-labelledby="about-methodology" data-testid="about-methodology">
        <h2 id="about-methodology">{ABOUT_METHODOLOGY_TITLE}</h2>
        <Labelled items={ABOUT_METHODOLOGY_ITEMS} />
      </section>

      <section aria-labelledby="about-advisory" data-testid="about-advisory">
        <h2 id="about-advisory">{ABOUT_ADVISORY_TITLE}</h2>
        {ABOUT_ADVISORY_PARAGRAPHS.map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
        <p data-testid="about-youtube">
          <strong>{ABOUT_YOUTUBE.label}:</strong>{" "}
          <a href={ABOUT_YOUTUBE.href} target="_blank" rel="noopener noreferrer">
            {ABOUT_YOUTUBE.handle} {ABOUT_YOUTUBE.site}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
        <p data-testid="about-linkedin">
          <strong>{ABOUT_LINKEDIN.label}:</strong>{" "}
          <a href={ABOUT_LINKEDIN.href} target="_blank" rel="noopener noreferrer" className="wrap-url">
            {ABOUT_LINKEDIN.displayUrl}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </section>

      <section aria-labelledby="about-independence" data-testid="about-independence">
        <h2 id="about-independence">{ABOUT_INDEPENDENCE_TITLE}</h2>
        <Labelled items={ABOUT_INDEPENDENCE_ITEMS} />
      </section>
    </>
  );
}
