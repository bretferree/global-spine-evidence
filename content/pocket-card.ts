// 5-Question Doctor Visit Pocket Card. DRAFT wording awaiting Dr. Ferree's approval.

export const POCKET_CARD_TITLE = "5-Question Doctor Visit Pocket Card";

export const POCKET_CARD_INTRO =
  "Print this card and bring it to your visit. Write down the answers. It is fine to ask for time to think before you decide.";

export const POCKET_CARD_QUESTIONS: readonly string[] = [
  "How many of these operations have you done in the last two years, and how many of them included a fusion?",
  "Can you share your HIPAA-compliant 2-year hospital recertification case log for this operation?",
  "Would a decompression without fusion work for me, and if not, why not?",
  "What are my non-surgical options, and what happens if I wait?",
  "What results and complications have your own patients had, and how often is a second operation needed?",
];

/** The question the card highlights: the specification asks for the case-log request to stand out. */
export const POCKET_CARD_HIGHLIGHTED_QUESTION = POCKET_CARD_QUESTIONS[1];

export const POCKET_CARD_NOTE =
  "Global Spine Evidence is a free educational site. This card is not medical advice.";
