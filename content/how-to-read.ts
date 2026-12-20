// "How to Read These Numbers" callout.
// Scandinavian benchmarks bullet is Dr. Ferree's wording (December 16, 2026).
// The procedure volume and ratio bullet is Dr. Ferree's wording (December 17, 2026).
// The other three bullets, title, and footnote remain house-drafted educational notes.
// The color badge legend's green, yellow and red lines are Dr. Ferree's wording (December 19, 2026),
// with the red line's first sentence as he confirmed it that day and the yellow line's second
// and third sentences added with his approval on December 20, 2026; the gray line, the legend's
// title and its first sentence are house-drafted.

import { BADGE_TITLES, type BadgeKind } from "@/content/profile";

export const HOW_TO_READ_TITLE = "How to Read These Numbers";

export const SCANDINAVIAN_BENCHMARK_TEXT =
  "While the U.S. and Sweden perform virtually identical rates of hip replacements and lumbar microdiscectomies per capita, U.S. surgeons perform 4x to 5x more spinal fusions per capita overall—and 5x to 7x more lumbar fusions (~85–105+ per 100,000 in the U.S. vs. ~11–19 per 100,000 across Sweden, Norway, and Denmark). For lumbar spinal stenosis with degenerative spondylolisthesis, Norwegian registry data shows surgeons now fuse only 7% of patients (a ~13:1 decompression-to-fusion ratio), whereas U.S. surgeons fuse 60% to 90%+. A decompression-to-fusion ratio above 3.0 : 1 (meaning more than 3 decompressions without fusion for every 1 fusion) indicates a practice pattern much closer to Scandinavian evidence-based guidelines.";

export const VOLUME_AND_RATIO_HEADING = "How procedure volume and ratio work together (skill + judgment)";

export const VOLUME_AND_RATIO_TEXT =
  "Published surgical research consistently links higher surgeon procedure volume with lower complication rates and better technical execution. Pairing high volume in a specific procedure (such as lumbar microdiscectomy, laminectomy, posterior cervical foraminotomy, or ACDF) with a higher decompression-to-fusion ratio helps patients identify surgeons who combine strong technical skill with conservative, evidence-based surgical judgment.";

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
    heading: VOLUME_AND_RATIO_HEADING,
    body: VOLUME_AND_RATIO_TEXT,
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

export const BADGE_LEGEND_LEAD = "Practice pattern badges are shown for the low back (lumbar) only.";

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
    text: "Performs 1.5 to 2.9 decompressions for every 1 fusion. When CMS hid some counts, the badge goes by the lowest ratio those counts allow. Surgeons with at least 30 published decompressions and no published fusion count in any year also get this badge, unless they qualify for green.",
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
    text: "Too few Original Medicare cases to calculate a ratio (Low Medicare Volume), or years CMS hid (counts under 11) leave the ratio too uncertain to place in a color group (Mixed / Unclassified Volume).",
  },
];
