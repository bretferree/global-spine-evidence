import type { Metadata } from "next";
import {
  ABOUT_BIO_PENDING,
  ABOUT_LINKEDIN,
  ABOUT_LINKS_TITLE,
  ABOUT_PARAGRAPHS,
  ABOUT_TITLE,
  ABOUT_YOUTUBE,
} from "@/content/about";

export const metadata: Metadata = { title: ABOUT_TITLE };

export default function AboutPage() {
  return (
    <>
      <h1>{ABOUT_TITLE}</h1>
      {ABOUT_PARAGRAPHS.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p className="note" data-testid="bio-pending">
        {ABOUT_BIO_PENDING}
      </p>

      <section aria-labelledby="about-links" className="card" style={{ marginTop: "2rem" }} data-testid="about-links">
        <h2 id="about-links" style={{ marginTop: 0 }}>
          {ABOUT_LINKS_TITLE}
        </h2>
        <p>
          <strong>{ABOUT_YOUTUBE.label}:</strong>{" "}
          <a href={ABOUT_YOUTUBE.href} target="_blank" rel="noopener noreferrer" className="wrap-url">
            {ABOUT_YOUTUBE.displayUrl.includes("/") ? (
              <>
                {ABOUT_YOUTUBE.displayUrl.slice(0, ABOUT_YOUTUBE.displayUrl.indexOf("/") + 1)}
                <wbr />
                {ABOUT_YOUTUBE.displayUrl.slice(ABOUT_YOUTUBE.displayUrl.indexOf("/") + 1)}
              </>
            ) : (
              ABOUT_YOUTUBE.displayUrl
            )}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
        <p>{ABOUT_YOUTUBE.description}</p>
        <p style={{ marginBottom: 0 }}>
          <strong>{ABOUT_LINKEDIN.label}:</strong>{" "}
          <a href={ABOUT_LINKEDIN.href} target="_blank" rel="noopener noreferrer" className="wrap-url">
            {ABOUT_LINKEDIN.displayUrl}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </section>
    </>
  );
}
