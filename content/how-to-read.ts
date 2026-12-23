// "How We Calculate Surgical Judgment & Medicare Counts": behind a button that opens it on the
// homepage tabs, shown in full on every surgeon page (Dr. Ferree, December 23, 2026; the title is his,
// it was "How to Read These Numbers").
// Scandinavian benchmarks bullet is Dr. Ferree's wording (December 16, 2026).
// His procedure volume and ratio bullet (December 17, 2026) was taken out on December 20, 2026,
// at his request. The other three bullets, the exact badge rules and the footnote are house-drafted.
// The color badge legend's green, yellow and red lines are Dr. Ferree's wording (December 19, 2026),
// with the red line's first sentence as he confirmed it that day, the yellow line's second
// and third sentences added with his approval on December 20, 2026, and the yellow line's first
// sentence as he updated it later that day; the gray line, the legend's title and its first
// sentence are house-drafted.

import { BADGE_TITLES, type BadgeKind } from "@/content/profile";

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

export const BADGE_LEGEND_LEAD = "Surgical Judgment badges are shown for the low back (lumbar) only.";

export interface BadgeLegendItem {
  /** The badge kinds this line explains; the first sets the colour of its dot. */
  kinds: readonly BadgeKind[];
  colour: string;
  /** The badge name or names after the colour. */
  title: string;
  text: string;
  fromClient?: boolean;
}

export const BADGE_LEGEND_ITEMS: ReadonlyArray<BadgeLegendItem> = [
  {
    kinds: ["motion_preserving"],
    colour: "Green",
    title: BADGE_TITLES.motion_preserving,
    text: "Performs at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1), or consistently avoids fusion (<11 fusions/year with high decompression volume).",
    fromClient: true,
  },
  {
    kinds: ["balanced"],
    colour: "Yellow",
    title: BADGE_TITLES.balanced,
    text: "Performs at least 1.5 but fewer than 3 decompressions for every 1 fusion. When CMS hid some counts, the badge goes by the lowest ratio those counts allow. Surgeons with at least 30 published decompressions and no published fusion count in any year also get this badge, unless they qualify for green.",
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
    text: "The lowest possible ratio is at least 3.0 : 1. Surgeons also qualify with at least 60 published decompressions, no published fusion count in any year and a lowest possible ratio of at least 2.0 : 1.",
  },
  {
    kind: "balanced",
    text: "The lowest possible ratio is at least 1.5 : 1, or there are at least 30 published decompressions and no published fusion count in any year.",
  },
  { kind: "fusion_heavy", text: "Even the highest possible ratio is below 1.5 : 1." },
  { kind: "unclassified", text: "None of the rules above applies, because CMS hid some of the yearly counts." },
];
