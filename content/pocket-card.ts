// 5-Question Doctor Visit Pocket Card.
// Question #2 and its "Why ask" explanation are Dr. Ferree's wording (December 16, 2026).
// Questions #1, #3 (highlighted hospital case-log request), #4, and #5 remain drafts
// awaiting Dr. Ferree's final wording.

export interface PocketCardItem {
  question: string;
  whyAsk?: string;
  highlighted?: boolean;
  fromClient?: boolean;
}

export const POCKET_CARD_TITLE = "5-Question Doctor Visit Pocket Card";

export const POCKET_CARD_INTRO =
  "Print this card and bring it to your visit. Write down the answers. It is fine to ask for time to think before you decide.";

export const POCKET_CARD_ITEMS: readonly PocketCardItem[] = [
  {
    question:
      "How many of these operations have you done in the last two years, and how many of them included a fusion?",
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
    question: "What are my non-surgical options, and what happens if I wait?",
  },
  {
    question:
      "What results and complications have your own patients had, and how often is a second operation needed?",
  },
];

export const POCKET_CARD_QUESTIONS: readonly string[] = POCKET_CARD_ITEMS.map((item) => item.question);

/** The question the card highlights: the specification asks for the case-log request to stand out. */
export const POCKET_CARD_HIGHLIGHTED_QUESTION =
  POCKET_CARD_ITEMS.find((item) => item.highlighted)?.question ?? POCKET_CARD_QUESTIONS[2];

export const POCKET_CARD_NOTE =
  "Global Spine Evidence is a free educational site. This card is not medical advice.";
