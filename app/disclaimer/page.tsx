import type { Metadata } from "next";
import { DISCLAIMER_SECTIONS, DISCLAIMER_TITLE } from "@/content/disclaimer";

export const metadata: Metadata = { title: DISCLAIMER_TITLE };

export default function DisclaimerPage() {
  return (
    <>
      <h1>{DISCLAIMER_TITLE}</h1>
      {DISCLAIMER_SECTIONS.map((section) => (
        <section key={section.heading} aria-labelledby={`h-${section.heading.replace(/\W+/g, "-").toLowerCase()}`}>
          <h2 id={`h-${section.heading.replace(/\W+/g, "-").toLowerCase()}`}>{section.heading}</h2>
          {section.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {section.bullets ? (
            <ul className="bullets">
              {section.bullets.map((b) => (
                <li key={b} className="mb-2">
                  {b}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </>
  );
}
