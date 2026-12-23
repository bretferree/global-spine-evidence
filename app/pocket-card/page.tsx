import type { Metadata } from "next";
import { MarkedText } from "@/components/MarkedText";
import { PrintButton } from "@/components/PrintButton";
import {
  CHECKLIST_COLUMNS,
  CHECKLIST_ROWS,
  CHECKLIST_TITLE,
  POCKET_CARD_FOOTER,
  POCKET_CARD_INTRO,
  POCKET_CARD_STEPS,
  POCKET_CARD_SUBTITLE,
  POCKET_CARD_TITLE,
} from "@/content/pocket-card";

export const metadata: Metadata = { title: POCKET_CARD_TITLE };

// On screen the card keeps the site's large text. Printed, it has its own compact layout
// (app/globals.css, @media print) so the whole card fits on one US Letter page.
export default function PocketCardPage() {
  return (
    <div className="pocket-page">
      <h1>{POCKET_CARD_TITLE}</h1>
      <p className="pocket-subtitle">{POCKET_CARD_SUBTITLE}</p>
      <p className="no-print">
        <PrintButton label="Print 1-Page Pocket Card" />
      </p>

      <div className="pocket-card" data-testid="pocket-card">
        <p className="pocket-lead">{POCKET_CARD_INTRO}</p>

        {POCKET_CARD_STEPS.map((step, i) => (
          <section
            key={step.title}
            className={step.highlighted ? "pocket-step pocket-highlight" : "pocket-step"}
            aria-labelledby={`pocket-step-${i + 1}`}
            data-testid="pocket-step"
          >
            <h2 id={`pocket-step-${i + 1}`}>{step.title}</h2>
            {step.items.map((item) => (
              <p key={item.label}>
                <strong>{item.label}:</strong> <MarkedText text={item.body} bold={item.bold} />
              </p>
            ))}
          </section>
        ))}

        <section className="pocket-checklist" aria-labelledby="pocket-checklist-title">
          <h2 id="pocket-checklist-title">{CHECKLIST_TITLE}</h2>
          <table className="checklist-table" data-testid="pocket-checklist">
            <thead>
              <tr>
                <th scope="col">{CHECKLIST_COLUMNS.evidenceAligned}</th>
                <th scope="col">{CHECKLIST_COLUMNS.caution}</th>
              </tr>
            </thead>
            <tbody>
              {CHECKLIST_ROWS.map((row) => (
                <tr key={row.evidenceAligned}>
                  <td>{row.evidenceAligned}</td>
                  <td>{row.caution}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <p className="pocket-footnote">{POCKET_CARD_FOOTER}</p>
      </div>
    </div>
  );
}
