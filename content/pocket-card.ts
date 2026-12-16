// 5-Question Doctor Visit Pocket Card.
// Intro and Questions #1, #2, #4, and #5 (with their "Why ask" explanations) are Dr. Ferree's
// wording (December 16, 2026). Question #3 keeps the highlighted HIPAA-compliant 2-year hospital
// recertification case log request in the heavy frame.

export interface PocketCardItem {
  question: string;
  whyAsk?: string;
  highlighted?: boolean;
  fromClient?: boolean;
}

export const POCKET_CARD_TITLE = "5-Question Doctor Visit Pocket Card";

export const POCKET_CARD_INTRO =
  "Print this 1-page checklist (or take a photo with your phone) and bring it to your spine consultation before agreeing to any back or neck surgery.";

export const POCKET_CARD_ITEMS: readonly PocketCardItem[] = [
  {
    question:
      "Have we truly exhausted structured non-surgical care—including flexion-based physical therapy, walking or cycling, and targeted injections—first?",
    whyAsk:
      "Across clinical studies, 80% to 95% of patients with back pain, sciatica, disc herniations, or lumbar spinal stenosis improve without needing spine surgery at all.",
    fromClient: true,
  },
  {
    question:
      "Do my standing bending (flexion-extension) X-rays show true mechanical instability—and if I have degenerative spondylolisthesis, why wouldn't a midline-preserving microdecompression without fusion work for me?",
    whyAsk:
      "Landmark New England Journal of Medicine randomized trials (2016 Swedish SSEP and 2021 Norwegian NORDSTEN-DS) proved that decompression without fusion gives the same pain and walking relief as fusion—without rods, screws, or fusion complications. Importantly, the NORDSTEN-DS trial specifically included patients who had slip motion between flexion and extension X-rays—a common reason U.S. surgeons recommend fusion—and still found no benefit from adding fusion.",
    fromClient: true,
  },
  {
    question:
      "Can you share your HIPAA-compliant 2-year hospital recertification case log for this operation?",
    highlighted: true,
  },
  {
    question:
      "If a fusion is truly necessary, can we fuse only the single unstable level and decompress any other tight levels without fusing them?",
    whyAsk:
      "Multilevel fusions act as a rigid lever arm that accelerates breakdown and fractures at neighboring discs.",
    fromClient: true,
  },
  {
    question:
      "What are the 5- and 10-year repeat surgery rates for this exact operation—not just the 1-year results?",
    whyAsk:
      "Adjacent segment breakdown and hardware complications typically appear 3 to 10+ years after fusion, long after the initial 3-month surgical checkup.",
    fromClient: true,
  },
];

export const POCKET_CARD_QUESTIONS: readonly string[] = POCKET_CARD_ITEMS.map((item) => item.question);

/** The question the card highlights: the specification asks for the case-log request to stand out. */
export const POCKET_CARD_HIGHLIGHTED_QUESTION =
  POCKET_CARD_ITEMS.find((item) => item.highlighted)?.question ?? POCKET_CARD_QUESTIONS[2];

export const POCKET_CARD_NOTE =
  "Global Spine Evidence is a free educational site. This card is not medical advice.";
