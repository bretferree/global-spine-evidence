import type { Metadata } from "next";
import { ABOUT_BIO_PENDING, ABOUT_PARAGRAPHS, ABOUT_TITLE } from "@/content/about";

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
    </>
  );
}
