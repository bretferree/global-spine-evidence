// Global Evidence Library editorial sections.
// Annual Update Commitment, Core Evidence Pillars (1 to 5), and the NORDSTEN-DS citation
// are Dr. Ferree's wording (December 16, 2026).

export interface KeyCitation {
  title: string;
  citation: string;
  summary: string;
}

export const EVIDENCE_TITLE = "Global Evidence Library";

export const EVIDENCE_INTRO =
  "Studies, guidelines and reviews about spine surgery, with a short plain-English summary of each. Newest first.";

export const ANNUAL_UPDATE_COMMITMENT_TITLE = "Annual Update Commitment";

export const ANNUAL_UPDATE_COMMITMENT_BODY =
  "We are committed to updating this Evidence Library annually with plain-English summaries and citations of the world’s most important randomized trials, systematic reviews, and independent clinical guidelines. This year’s focus is on spinal fusion; next year’s update will focus on non-operative treatments.";

export const CORE_PILLARS_TITLE = "Core Evidence Pillars";

export const CORE_EVIDENCE_PILLARS: readonly string[] = [
  "Non-operative treatments succeed in 80% to 95% of patients with back pain, sciatica, disc herniations, or spinal stenosis and should be thoroughly exhausted before considering spine surgery.",
  "Most lumbar spinal fusions performed in the U.S. are unnecessary—with U.S. surgeons performing 4x to 5x more fusions per capita than Scandinavian surgeons despite identical rates of hip replacements and lumbar microdiscectomies.",
  "Spinal fusion leads to repeat surgery or major complications in 20% to 40%+ of patients over 5 to 15 years.",
  "Spinal fusion causes severe, life-altering chronic pain and disability in a substantial number of patients.",
  "Minimally invasive surgery and newer implant technologies have not been shown to prevent adjacent segment disease, repeat surgery, or chronic disability.",
];

export const KEY_CITATIONS_TITLE = "Key Clinical Trials";

export const KEY_CITATIONS: readonly KeyCitation[] = [
  {
    title: "Norwegian Degenerative Spondylolisthesis Trial (NORDSTEN-DS — New England Journal of Medicine, 2021)",
    citation:
      "Austevoll IM, Hermansen E, Fagerland MW, et al. Decompression with or without Fusion in Degenerative Lumbar Spondylolisthesis. N Engl J Med. 2021;385(6):526-538.",
    summary:
      "Multicenter randomized noninferiority trial (N = 267) proving decompression alone was noninferior to decompression with instrumented fusion at 2 years (71.4% vs. 72.9% achieving clinically meaningful improvement). Crucially, this trial included patients with slip motion on standing flexion-extension bending X-rays—a finding commonly used in the U.S. to justify fusion—and demonstrated zero advantage from adding rods and screws.",
  },
];
