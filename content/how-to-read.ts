// "How We Calculate Surgical Judgment & Medicare Counts": behind a button that opens it on the
// homepage tabs, shown in full on every surgeon page (Dr. Ferree, December 23, 2026; the title is his,
// it was "How to Read These Numbers").
// Scandinavian benchmarks bullet is Dr. Ferree's wording (December 16, 2026).
// His procedure volume and ratio bullet (December 17, 2026) was taken out on December 20, 2026,
// at his request. The other three bullets, the exact badge rules and the footnote are house-drafted.
// The color badge legend's green, yellow and red lines are Dr. Ferree's wording (December 19, 2026),
// with the red line's first sentence as he confirmed it that day, the yellow line's second
// and third sentences added with his approval on December 20, 2026, and the yellow line's first
// sentence as he updated it later that day. The end of the green line, from "or has at least 30", describes the
// green rule he chose on December 29, 2026 (house-drafted). The gray line, the legend's title and its first
// sentence are house-drafted. The neck badge's names, colours and rules are Dr. Ferree's (December 24, 2026);
// the sentences that explain them are house-drafted.

import { BADGE_TITLES, NECK_BADGE_TITLES, type BadgeKind } from "@/content/profile";

export const HOW_TO_READ_TITLE = "How We Calculate Surgical Judgment & Medicare Counts";

export const SCANDINAVIAN_BENCHMARK_TEXT =
  "While the U.S. and Sweden perform virtually identical rates of hip replacements and lumbar microdiscectomies per capita, U.S. surgeons perform 4x to 5x more spinal fusions per capita overall—and 5x to 7x more lumbar fusions (~85–105+ per 100,000 in the U.S. vs. ~11–19 per 100,000 across Sweden, Norway, and Denmark). For lumbar spinal stenosis with degenerative spondylolisthesis, Norwegian registry data shows surgeons now fuse only 7% of patients (a ~13:1 decompression-to-fusion ratio), whereas U.S. surgeons fuse 60% to 90%+. A decompression-to-fusion ratio above 3.0 : 1 (meaning more than 3 decompressions without fusion for every 1 fusion) indicates a practice pattern much closer to Scandinavian evidence-based guidelines.";

export interface HowToReadItem {
  heading: string;
  body: string;
  fromClient?: boolean;
}

export const HOW_TO_READ_ITEMS: ReadonlyArray<HowToReadItem> = [
  {
    heading: "Scandinavian benchmarks",
    body: SCANDINAVIAN_BENCHMARK_TEXT,
    fromClient: true,
  },
  {
    heading: "Counts under 11 are hidden",
    body: "To protect patient privacy, CMS leaves out a procedure code when fewer than 11 Medicare patients had it with that surgeon in a year. In a yearly table, \"<11\" means every code in that group was left out: each code could be anywhere from 0 to 10 patients, and several codes together could cover more. \"Not published by CMS\" means no count was available for the whole period shown.",
  },
  {
    heading: "Original Medicare Part B only",
    body: "These numbers come from Original Medicare Part B claims. They leave out Medicare Advantage plans, private insurance, and patients under 65 who are not on Medicare. A surgeon's whole practice may be larger or different.",
  },
  {
    heading: "Some surgeons need more fusions",
    body: "Surgeons who work at trauma, tumor, or deformity centers may need to do more fusions for good reasons. A lower ratio does not always mean lower quality. Ask the surgeon about the patients they treat.",
  },
];

export const HOW_TO_READ_FOOTNOTE =
  "These numbers are for education. They are not medical advice and do not rate any surgeon.";

// ---------------------------------------------------------------- color badge legend

export const BADGE_LEGEND_TITLE = "Color Badge Legend";

export const BADGE_LEGEND_LEAD =
  "Each surgeon's page has two color badges, one for the low back and one for the neck. They use the same colors but different rules, so a surgeon can have a different color for each.";

/** The headings over the low back and neck parts of the legend and of the exact rules. */
export const BADGE_REGION_HEADINGS = {
  lumbar: "Low back: Surgical Judgment badge",
  cervical: "Neck: Cervical Decompression Badge",
} as const;

export interface BadgeLegendItem {
  /** The badge kinds this line explains; the first sets the colour of its dot. */
  kinds: readonly BadgeKind[];
  colour: string;
  /** The badge name or names after the colour. */
  title: string;
  text: string;
  /** The line is Dr. Ferree's (on the neck lines: its colour and name, not the explanation) and keeps his dash. */
  fromClient?: boolean;
}

export const BADGE_LEGEND_ITEMS: ReadonlyArray<BadgeLegendItem> = [
  {
    kinds: ["motion_preserving"],
    colour: "Green",
    title: BADGE_TITLES.motion_preserving,
    text: "Performs at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1), or has at least 30 published decompressions, a lowest possible ratio of at least 2.0 : 1, and a published fusion count in no more than one year.",
    fromClient: true,
  },
  {
    kinds: ["balanced"],
    colour: "Yellow",
    title: BADGE_TITLES.balanced,
    text: "Performs at least 1.5 but fewer than 3 decompressions for every 1 fusion. When CMS hid some counts, the badge goes by the lowest ratio those counts allow. Surgeons with at least 30 published decompressions and no published fusion count in any year also get this badge. A surgeon who qualifies for green gets the green badge instead.",
    fromClient: true,
  },
  {
    kinds: ["fusion_heavy"],
    colour: "Red",
    title: BADGE_TITLES.fusion_heavy,
    text: "Performs fewer than 1.5 decompressions alone for every 1 fusion (< 1.5 : 1). (Surgeons treating trauma, tumors, or severe deformity may legitimately perform more fusions—ask about their clinical focus.)",
    fromClient: true,
  },
  {
    kinds: ["low_volume", "unclassified"],
    colour: "Gray",
    title: `${BADGE_TITLES.low_volume} or ${BADGE_TITLES.unclassified}`,
    text: "Too few Original Medicare cases to calculate a ratio (Low Medicare Volume), or years CMS hid (counts under 11) leave the ratio too uncertain to place in a color group (Partial Data).",
  },
];

export const NECK_BADGE_LEGEND_LEAD =
  "The neck badge goes by the decompression share: out of a surgeon's neck decompressions and fusions together, how many were decompressions without fusion. When CMS published no count for one of the two in a year, we estimate it as 0 to 10 for that year. CMS hides each procedure code separately, so where it hid several, the actual share can fall outside our estimates.";

export const NECK_BADGE_LEGEND_ITEMS: ReadonlyArray<BadgeLegendItem> = [
  {
    kinds: ["motion_preserving"],
    colour: "Green",
    title: NECK_BADGE_TITLES.motion_preserving,
    text: "At least 30 published decompressions and a lowest estimated decompression share of at least 40%.",
    fromClient: true,
  },
  {
    kinds: ["balanced"],
    colour: "Yellow",
    title: NECK_BADGE_TITLES.balanced,
    text: "At least 15 published decompressions and a lowest estimated decompression share of at least 25%, but not enough for green.",
    fromClient: true,
  },
  {
    kinds: ["fusion_heavy"],
    colour: "Red",
    title: NECK_BADGE_TITLES.fusion_heavy,
    text: "Even the highest estimated decompression share is under 25%. (Surgeons treating trauma, tumors, or severe deformity may legitimately perform more fusions. Ask about their clinical focus.)",
    fromClient: true,
  },
  {
    kinds: ["low_volume", "unclassified"],
    colour: "Gray",
    title: `${NECK_BADGE_TITLES.low_volume} or ${NECK_BADGE_TITLES.unclassified}`,
    text: "Too few Original Medicare cases to calculate a share (Low Medicare Volume), or too much is hidden, or too few decompressions are published, to place the surgeon in a color group (Partial Data).",
  },
];

/** After the neck lines, next to a sample of the badge's own style. */
export const TDR_LEGEND_TITLE = "Cervical Disc Replacement (TDR)";
export const TDR_LEGEND_TEXT =
  "A separate badge for information only, shown when CMS published a count for cervical disc replacement (22856). It lists the number of published cases. Disc replacements are not part of the decompression share.";

// ---------------------------------------------------------------- exact badge rules

// The rules lib/bounds.ts applies (practiceBadge), in the order it applies them. Until December 23, 2026
// the first three stood under the group headings of the low back results.
export const BADGE_RULES_TITLE = "Exact Badge Rules";

export const BADGE_RULES_LEAD =
  "Each badge compares a surgeon's low back decompressions without fusion with the same surgeon's low back fusions. Only years in which CMS published at least one spine procedure count for that surgeon are used. If CMS hid either low back count in one of those years, that count is taken as 0 to 10, so a surgeon can have a lowest possible and a highest possible ratio. Where CMS hid several procedure codes, the actual number can be higher. The rules are checked in this order, and the first one that fits sets the badge.";

export const BADGE_RULES: ReadonlyArray<{ kind: BadgeKind; text: string }> = [
  { kind: "low_volume", text: "CMS published no low back decompression or fusion count in any year." },
  {
    kind: "motion_preserving",
    text: "The lowest possible ratio is at least 3.0 : 1. Surgeons also qualify with at least 30 published decompressions, a lowest possible ratio of at least 2.0 : 1 and a published fusion count in no more than one year.",
  },
  {
    kind: "balanced",
    text: "The lowest possible ratio is at least 1.5 : 1, or there are at least 30 published decompressions and no published fusion count in any year.",
  },
  { kind: "fusion_heavy", text: "Even the highest possible ratio is below 1.5 : 1." },
  { kind: "unclassified", text: "None of the rules above applies, because CMS hid some of the yearly counts." },
];

export const NECK_BADGE_RULES_LEAD =
  "This badge compares a surgeon's neck decompressions without fusion (63020, 63045, 63001 and 63015) with the same surgeon's neck fusions (22551, 22554 and 22600). The decompression share is the decompressions divided by the decompressions and fusions together. The years used, and the 0 to 10 for each hidden count, are the same as for the low back badge, so a surgeon can have a lowest possible and a highest possible share. Both are limits under that estimate: where CMS hid several procedure codes, the actual share can fall outside them. The rules are checked in this order, and the first one that fits sets the badge.";

// neckBadge in lib/bounds.ts, in the order it applies them.
export const NECK_BADGE_RULES: ReadonlyArray<{ kind: BadgeKind; text: string }> = [
  { kind: "low_volume", text: "CMS published no neck decompression, fusion or disc replacement count in any year." },
  {
    kind: "motion_preserving",
    text: "The lowest possible share is at least 40%, with at least 30 published decompressions.",
  },
  {
    kind: "balanced",
    text: "The lowest possible share is at least 25% and under 40%, with at least 15 published decompressions. Surgeons also qualify with a lowest possible share of at least 40% and 15 to 29 published decompressions.",
  },
  {
    kind: "fusion_heavy",
    text: "CMS published a neck fusion count in at least one year, and even the highest possible share is under 25%.",
  },
  {
    kind: "unclassified",
    text: "None of the rules above applies, because CMS hid some of the yearly counts or published fewer than 15 decompressions.",
  },
];
