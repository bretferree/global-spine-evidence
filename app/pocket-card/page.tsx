import type { Metadata } from "next";
import { PrintButton } from "@/components/PrintButton";
import {
  POCKET_CARD_HIGHLIGHTED_QUESTION,
  POCKET_CARD_INTRO,
  POCKET_CARD_NOTE,
  POCKET_CARD_QUESTIONS,
  POCKET_CARD_TITLE,
} from "@/content/pocket-card";
import { SITE_NAME } from "@/content/site";

export const metadata: Metadata = { title: POCKET_CARD_TITLE };

export default function PocketCardPage() {
  return (
    <div className="pocket-page">
      <h1>{POCKET_CARD_TITLE}</h1>
      <p className="pocket-intro">{POCKET_CARD_INTRO}</p>
      <p className="pocket-intro no-print">
        <PrintButton label="Print 1-Page Pocket Card" />
      </p>

      <section className="pocket-card" aria-labelledby="pocket-questions">
        <h2 id="pocket-questions" className="sr-only">
          The five questions
        </h2>
        <ol>
          {POCKET_CARD_QUESTIONS.map((q) =>
            q === POCKET_CARD_HIGHLIGHTED_QUESTION ? (
              <li key={q} className="pocket-highlight">
                <strong>{q}</strong>
              </li>
            ) : (
              <li key={q}>{q}</li>
            ),
          )}
        </ol>
        <p className="write-label" style={{ margin: "1.25rem 0 0" }}>
          Doctor&rsquo;s name
        </p>
        <div className="write-line" aria-hidden="true" />
        <p className="write-label" style={{ margin: "0.75rem 0 0" }}>
          Date
        </p>
        <div className="write-line" aria-hidden="true" />
        <p className="hint" style={{ margin: "0.75rem 0 0" }}>
          {SITE_NAME}, GlobalSpineEvidence.org. {POCKET_CARD_NOTE}
        </p>
      </section>
    </div>
  );
}
