import type { Metadata } from "next";
import { NominationForm } from "@/components/NominationForm";

export const metadata: Metadata = { title: "Nominate a Surgeon" };

export default function NominatePage() {
  return (
    <>
      <h1>Nominate a Surgeon</h1>
      <p>Is there a spine surgeon you would like us to know about? Tell us who they are and why you are nominating them.</p>
      <p>All four boxes are needed.</p>
      {/* Server component, rendered once per request: the time the form was shown (bot check). */}
      {/* eslint-disable-next-line react-hooks/purity */}
      <NominationForm renderedAt={Date.now()} />
    </>
  );
}
