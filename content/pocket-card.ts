// Shared Decision-Making Pocket Card.
// The Pocket Card is based on Dr. Ferree's Phase 2 specification
// (December 17, 2026), which replaces the earlier 5-question card. The four checklist rows are
// from his message of December 18, 2026 (the table did not come through the first time); only
// the missing space after "Caution Sign:" in the first row was put back. Step 1's question for a
// low ratio reads as he gave it on December 20, 2026 (without "or disc herniations"), and the
// Action Tip at the end of Step 1 is from his Phase 5 list (December 23, 2026).
// Step 3's question, Step 5's title and question ("anonymous", "the past year") and the checklist's title are
// from December 29, 2026; Step 5's question joins his new wording to its earlier ending, and the word
// "anonymous" was added to its Evidence Benchmark to match.
// Step 5 keeps the heavy frame the original specification asked for on the case-log request.

export interface PocketCardStep {
  title: string;
  highlighted?: boolean;
  /** `bold`: phrases of the body shown in bold. */
  items: ReadonlyArray<{ label: string; body: string; bold?: readonly string[] }>;
}

export const POCKET_CARD_TITLE = "Shared Decision-Making Pocket Card";

export const POCKET_CARD_SUBTITLE = "How to Verify Your Spine Surgery Options Before You Decide";

export const POCKET_CARD_INTRO =
  "Bring this checklist to your surgical consultation. Rather than relying solely on verbal reassurances, use these five evidence-based verification steps to confirm whether non-surgical care or a motion-preserving procedure is right for you.";

export const POCKET_CARD_STEPS: readonly PocketCardStep[] = [
  {
    title: "Step 1: Verify Your Surgeon's Medicare Practice Pattern Before Your Visit",
    items: [
      { label: "Action", body: "Look up your surgeon on GlobalSpineEvidence.org prior to your appointment to check their Decompression-to-Fusion Ratio and specific procedure volume." },
      { label: "Why It Matters", body: "U.S. surgeons perform 4x to 7x more spinal fusions per capita than Scandinavian surgeons, even though randomized trials show that adding fusion for common conditions provides no better long-term pain relief or function than decompression alone—while carrying higher risks of complications and 5- to 10-year reoperations. High volume in your specific procedure (such as microdiscectomy, laminectomy, posterior cervical foraminotomy, or ACDF) combined with a 3.0 : 1 or higher decompression-to-fusion ratio indicates strong technical skill paired with conservative surgical judgment." },
      { label: "What to Ask if Their Ratio Is Low", body: "\"Your public Medicare data shows a high rate of spinal fusions relative to decompressions alone. Does your practice focus on trauma, tumors, or severe spinal deformity—or do you routinely fuse patients with standard spinal stenosis?\"" },
      {
        label: "Action Tip",
        body: "If your surgeon has a Red (Fusion-Heavy) badge on GlobalSpineEvidence.org and recommends a fusion for standard spinal stenosis, strongly consider getting a second opinion from a Green-badge (Motion-Preserving Focus) surgeon before scheduling surgery.",
        bold: ["Red (Fusion-Heavy)", "Green-badge (Motion-Preserving Focus)"],
      },
    ],
  },
  {
    title: "Step 2: Confirm Whether Non-Surgical Care Has Been Fully Explored",
    items: [
      { label: "Question to Ask", body: "\"In the absence of progressive nerve weakness or bowel/bladder symptoms, what is my likelihood of recovering without surgery using a structured non-operative program?\"" },
      { label: "Evidence Benchmark", body: "Clinical studies show that 80% to 95% of patients with acute lumbar disc herniations and 70% to 80% of motivated patients with lumbar spinal stenosis improve without surgery through targeted physical therapy, manual therapy/traction, anti-inflammatory care, or epidural steroid injections." },
      { label: "Watch Out For", body: "Being rushed into elective surgery without completing a structured conservative trial when no urgent neurological emergency exists." },
    ],
  },
  {
    title: "Step 3: Ask for Objective Imaging Proof of \"Instability\" Before Agreeing to a Fusion",
    items: [
      { label: "Question to Ask", body: "\"Did I get standing flexion-extension X-rays? Did they show abnormal motion? Is that a matter of judgment, or would any surgeon I go to for a second opinion find that as well?\"" },
      { label: "Evidence Benchmark", body: "Landmark randomized controlled trials—including the Norwegian Degenerative Spondylolisthesis and Spinal Stenosis Trial (NORDSTEN-DS) and the Swedish Spinal Stenosis Study (SSSS)—proved that adding fusion to decompression for lumbar spinal stenosis (even with stable Grade I spondylolisthesis) provides no better pain relief or function at 2 and 5 years, while increasing complications, recovery time, and hospital costs." },
      { label: "Watch Out For", body: "Vague verbal explanations such as \"your spine is unstable\" or \"we need to fuse it so the pain doesn't come back\" when flexion-extension X-rays show no abnormal movement." },
    ],
  },
  {
    title: "Step 4: Ask About 5- to 10-Year Reoperation Rates—Not Just 1-Year Results",
    items: [
      { label: "Question to Ask", body: "\"What are the 5- to 10-year reoperation and adjacent segment disease rates for the exact procedure you are recommending?\"" },
      { label: "Evidence Benchmark", body: "Fusing one or two spinal segments transfers extra mechanical stress onto the discs above and below the fusion. National registry data (such as Swespine) shows that roughly 1 in 4 to 1 in 3 fusion patients require additional spine surgery within 5 to 10 years, whereas midline-preserving decompression alone carries a much lower long-term reoperation rate (~5% to 6%)." },
      { label: "Watch Out For", body: "Surgeons who cite only 1- or 2-year trial results without discussing long-term adjacent segment wear." },
    ],
  },
  {
    title: "Step 5: Request Anonymous Outcome & Case Log Transparency",
    highlighted: true,
    items: [
      { label: "Question to Ask", body: "\"Can you share an anonymous summary of the procedures you have performed over the past year—referred to as 'de-identified' case logs by hospital credentialing and board recertification bodies—and your personal complication/reoperation rates for this operation?\"" },
      { label: "Evidence Benchmark", body: "Board-certified spine surgeons already maintain anonymous (\"de-identified\") surgical case logs for hospital credentialing and board recertification. Reviewing a surgeon's actual case mix—alongside their public Medicare data—confirms whether they regularly perform motion-preserving alternatives or default to fusion." },
      { label: "Watch Out For", body: "Defensiveness or refusal to discuss personal surgical volumes, alternatives, or a second opinion." },
    ],
  },
];

export const CHECKLIST_TITLE = "Quick Green-Flag vs. Caution Checklist";

export const CHECKLIST_COLUMNS = { evidenceAligned: "Evidence-Aligned Sign", caution: "Caution Sign" } as const;

export const CHECKLIST_ROWS: ReadonlyArray<{ evidenceAligned: string; caution: string }> = [
  { evidenceAligned: "Encourages structured non-surgical care first when safe", caution: "Recommends immediate elective fusion without a conservative trial" },
  { evidenceAligned: "Shows standing flexion-extension X-rays before suggesting fusion", caution: "Claims \"instability\" verbally without dynamic X-ray proof" },
  { evidenceAligned: "Explains decompression-alone vs. fusion using 5-year trial data", caution: "Dismisses decompression alone without explaining why" },
  { evidenceAligned: "Welcomes questions and encourages an independent second opinion", caution: "Pressures you to schedule quickly or discourages second opinions" },
];

export const POCKET_CARD_FOOTER =
  "Educational resource provided by Global Spine Evidence. For informational and shared decision-making purposes only; not medical advice.";
