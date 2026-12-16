import type { Metadata } from "next";
import { NominationForm } from "@/components/NominationForm";
import { NOMINATE_INTRO_PARAGRAPHS, NOMINATE_REQUIRED_NOTE, NOMINATE_TITLE } from "@/content/nominate";

export const metadata: Metadata = { title: NOMINATE_TITLE };

export default function NominatePage() {
  return (
    <>
      <h1>{NOMINATE_TITLE}</h1>
      {NOMINATE_INTRO_PARAGRAPHS.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p>{NOMINATE_REQUIRED_NOTE}</p>
      {/* Server component, rendered once per request: the time the form was shown (bot check). */}
      {/* eslint-disable-next-line react-hooks/purity */}
      <NominationForm renderedAt={Date.now()} />
    </>
  );
}
