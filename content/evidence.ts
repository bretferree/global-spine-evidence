// Global Evidence Library editorial sections.
// Annual Update Commitment, Core Evidence Pillars (1 to 5), and Landmark Clinical Trials
// & National Spine Registries are Dr. Ferree's wording (December 16, 2026). Phase 2
// (December 17, 2026): the 5-year NORDSTEN-DS citation's authors and title, and SSSS for the
// Swedish Spinal Stenosis Study, as he gave them.

export interface KeyCitation {
  title: string;
  citation?: string;
  summary: string;
}

export const EVIDENCE_TITLE = "Global Evidence Library";

export const EVIDENCE_INTRO =
  "Studies, guidelines and reviews about spine surgery, with a short plain-English summary of each. Additional studies and guidelines are listed newest first.";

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

export const KEY_CITATIONS_TITLE = "Landmark Clinical Trials & National Spine Registries";

export const KEY_CITATIONS: readonly KeyCitation[] = [
  {
    title: "Norwegian Degenerative Spondylolisthesis Trial (NORDSTEN-DS — New England Journal of Medicine, 2021)",
    citation:
      "Austevoll IM, Hermansen E, Fagerland MW, et al. Decompression with or without Fusion in Degenerative Lumbar Spondylolisthesis. N Engl J Med. 2021;385(6):526-538.",
    summary:
      "Multicenter randomized noninferiority trial (N = 267) proving decompression alone was noninferior to decompression with instrumented fusion at 2 years (71.4% vs. 72.9% achieving clinically meaningful improvement). Crucially, this trial included patients with slip motion on standing flexion-extension bending X-rays—a finding commonly used in the U.S. to justify fusion—and demonstrated zero advantage from adding rods and screws.",
  },
  {
    title: "Swedish Spinal Stenosis Study (SSSS — New England Journal of Medicine, 2016)",
    citation:
      "Försth P, Ólafsson G, Carlsson T, et al. A Randomized, Controlled Trial of Fusion Surgery for Lumbar Spinal Stenosis. N Engl J Med. 2016;374(15):1413-1423.",
    summary:
      "Multicenter randomized trial (N = 247, including patients with degenerative spondylolisthesis) demonstrating no clinical benefit in pain, walking distance, or disability from adding fusion to decompression at 2 and 5 years, while fusion nearly doubled operative time, blood loss, hospital stay, and cost.",
  },
  {
    title: "Norwegian NORDSTEN-DS 5-Year Follow-Up (The BMJ, 2024)",
    citation:
      "Kgomotso EL, Hellum C, Fagerland MW, et al. Decompression alone or with fusion for degenerative lumbar spondylolisthesis (Nordsten-DS): five year follow-up of a randomised, multicentre, non-inferiority trial. BMJ. 2024;386:e079771.",
    summary:
      "Confirmed at 5 years that decompression alone remained equally effective (63% vs. 63% achieving meaningful functional improvement) with zero long-term advantage from adding rods and screws.",
  },
  {
    title: "Swespine (Swedish Spine Register — swespine.se)",
    summary:
      "Tracks >90% of spine surgeries across Sweden with long-term 2-, 5-, and 10-year outcomes, including the 2,521-patient study showing extending an existing fusion causes higher 10-year repeat surgery (31% vs. 23%) than decompression without fusion extension.",
  },
  {
    title:
      "NORspine (Norwegian Registry for Spine Surgery — norspine.no), DaneSpine (Denmark), & FinSpine (Finland)",
    summary:
      "Nationwide population registries demonstrating 5x to 7x lower lumbar fusion rates (~11–19 per 100,000 in Sweden, Norway, and Denmark) and 3x to 4x lower cervical and thoracic fusion rates compared with the U.S.",
  },
  {
    title: "Cochrane Back and Neck (cochranelibrary.com) & UK NICE Guidelines (nice.org.uk — NG59)",
    summary:
      "Independent evidence reviews confirming non-operative care succeeds in 80%–95% of patients and recommending against spinal fusion for non-specific low back pain outside clinical trials.",
  },
];
