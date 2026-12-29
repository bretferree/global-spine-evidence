// Surgeon profile page: practice pattern badges and the surgical balance summary.
// The badge names, the ratio thresholds and the sub-labels are Dr. Ferree's wording and rules
// (Phase 2 specification, December 17, 2026), with the bounds counted at 10 for each hidden
// year, as he confirmed on December 18, 2026. The sentence templates in lib/bounds.ts follow
// his three example profile cards. "Partial Data" is his name for the second gray badge
// (Phase 5, December 23, 2026; it was "Mixed / Unclassified Volume").

export const BADGE_TITLES = {
  low_volume: "Low Medicare Volume",
  motion_preserving: "Motion-Preserving Focus",
  balanced: "Balanced / Mixed Practice",
  fusion_heavy: "Fusion-Heavy Practice",
  unclassified: "Partial Data",
} as const;

export type BadgeKind = keyof typeof BADGE_TITLES;

/**
 * The Cervical Decompression Badge's names, in Dr. Ferree's words (December 24, 2026). It has the same
 * five kinds as the low back badge: the kind sets the colour and the place in a list, the region the name.
 */
export const NECK_BADGE_TITLES: Record<BadgeKind, string> = {
  low_volume: "Low Medicare Volume",
  motion_preserving: "Cervical Decompression Focus",
  balanced: "Balanced / Selective Cervical Practice",
  fusion_heavy: "Fusion-Predominant Cervical Practice",
  unclassified: "Partial Data",
};

export const REGION_BADGE_TITLES: Record<"lumbar" | "cervical", Record<BadgeKind, string>> = {
  lumbar: BADGE_TITLES,
  cervical: NECK_BADGE_TITLES,
};

/** The colour each badge is named by, for its screen-reader text (as in the color badge legend, December 19, 2026). */
export const BADGE_COLOURS: Record<BadgeKind, string> = {
  low_volume: "gray",
  motion_preserving: "green",
  balanced: "yellow",
  fusion_heavy: "red",
  unclassified: "gray",
};

export const BADGE_SUBLABELS = {
  low_volume: "Too few Original Medicare cases to determine a ratio.",
  motion_preserving_ratio: "Ratio ≥ 3.0 : 1",
  motion_preserving_floor: (floor: string) => `At least ${floor} : 1 floor — consistently avoids fusion`,
  // With one published fusion year (December 29, 2026): "At least 2.93 : 1 floor", or "Ratio 2.5 : 1" when nothing was hidden.
  motion_preserving_one_fusion_year: (ratio: string, exact: boolean) =>
    `${ratio} : 1${exact ? "" : " floor"} — published fusion count in only one year`,
  balanced_ratio: "Ratio between 1.5 : 1 and 2.9 : 1",
  balanced_ratio_bounded: "Lowest possible ratio of at least 1.5 : 1 and under 3.0 : 1",
  balanced_floor: (floor: string) => `Fusions <11 every year; at least ${floor} : 1 floor`,
  fusion_heavy: "Ratio < 1.5 : 1 — ask about clinical focus (e.g., trauma, tumor, deformity)",
  unclassified: "Partial CMS suppression — review year-by-year table.",
} as const;

/**
 * Under the neck badge on the surgeon page (house-drafted from Dr. Ferree's rules, December 24, 2026).
 * Partial Data has its own line: a neck surgeon can also land there with every count published but
 * fewer than 15 decompressions. "Estimated" because each hidden year counts as 0 to 10 for the whole
 * group: where CMS hid several codes, the actual share can fall outside the two limits.
 */
export const NECK_BADGE_SUBLABELS = {
  low_volume: BADGE_SUBLABELS.low_volume,
  motion_preserving: "The lowest estimated decompression share is at least 40%",
  balanced_share: "The lowest estimated decompression share is at least 25% and under 40%",
  balanced_fewer_cases: "The lowest estimated decompression share is at least 40%, with 15 to 29 published decompressions",
  fusion_heavy: "The highest estimated decompression share is under 25%. Ask about clinical focus (e.g., trauma, tumor, deformity)",
  unclassified: "Hidden counts, or fewer than 15 published decompressions. Review the year-by-year table.",
} as const;

export const SURGICAL_BALANCE_TITLE = "Surgical Balance";
export const PLAIN_SUMMARY_LABEL = "Plain-English Summary:";
export const BAR_DECOMP_LABEL = "Decompression Without Fusion";
export const BAR_FUSION_LABEL = "Spinal Fusion";
export const RATIO_LABEL = "Decompression-to-Fusion Ratio";

// Directly beneath the red badge at the top of a surgeon page. Dr. Ferree's words, with the words he
// set in bold and the tab he set in italics, here a link that opens it (Phase 5, December 23, 2026).
export const RED_NEXT_STEP_LABEL = "Next Step:";
export const RED_NEXT_STEP_TEXT =
  "If a surgeon with a Fusion-Heavy Practice badge has recommended a spinal fusion—and you do not have spinal trauma, a tumor, or severe deformity—we strongly recommend getting an independent second opinion from a surgeon with a green Motion-Preserving Focus badge using the Surgical Judgment Near You tab.";
export const RED_NEXT_STEP_BOLD: readonly string[] = [
  "Fusion-Heavy Practice",
  "second opinion from a surgeon with a green Motion-Preserving Focus badge",
];
export const RED_NEXT_STEP_TAB = "Surgical Judgment Near You";

/**
 * The same under a red neck badge (Dr. Ferree's points, December 24, 2026; house-drafted to match the
 * line above). The link opens the tab with Cervical (neck) chosen. The wider search is in it because
 * many red neck surgeons have no green or yellow one close by.
 */
export const NECK_NEXT_STEP_TEXT =
  "If a surgeon with a Fusion-Predominant Cervical Practice badge has recommended a cervical (neck) fusion, and you do not have spinal trauma, a tumor, or severe deformity, consider getting a second opinion from a surgeon with a Green or Yellow neck badge (Cervical Decompression Focus or Balanced / Selective Cervical Practice). Choose Cervical (neck) in the Surgical Judgment Near You tab, and open the surgeon's profile page to check their low back badge as well. If no surgeon with a Green or Yellow neck badge comes up nearby, search again with a larger travel radius.";
export const NECK_NEXT_STEP_BOLD: readonly string[] = [
  "Fusion-Predominant Cervical Practice",
  "second opinion from a surgeon with a Green or Yellow neck badge",
];

/** Under the badges at the top of the surgeon page. */
export const BADGES_NOTE =
  "The badges and numbers on this page describe public Medicare counts. They are not a rating of this surgeon.";

/** Above search results that show practice pattern badges (every search result since December 20, 2026). */
export const SEARCH_BADGES_NOTE =
  "The badges and numbers on this page describe public Medicare counts. They are not a rating of any surgeon.";

/** The spine regions with a badge, in the order the surgeon page shows them (the neck since December 24, 2026). */
export const BADGE_REGIONS: readonly ("lumbar" | "cervical")[] = ["lumbar", "cervical"];

/** On low back search cards, the label before the badge name (Phase 5, December 23, 2026). */
export const CARD_BADGE_LABEL = "Surgical Judgment:";

/** On neck search cards, the label before the neck badge's name (Dr. Ferree's name for it, December 24, 2026). */
export const NECK_BADGE_LABEL = "Cervical Decompression Badge:";

/**
 * The separate informational badge for surgeons with a published 22856 count, in Dr. Ferree's words
 * (December 24, 2026): "Cervical Disc Replacement (TDR): [X] Published Cases".
 */
export const TDR_BADGE_LABEL = "Cervical Disc Replacement (TDR):";
export const TDR_BADGE_UNIT = "Published Cases";

// The low back badge came off the neck cards when the neck got its own (Dr. Ferree, December 24, 2026).
// This note above the neck results, and the line on each neck card's profile link, say where it is.
export const LOW_BACK_ON_PROFILE_NOTE =
  "Open any surgeon's full profile page to also see their Low Back Surgical Judgment badge.";
export const CARD_PROFILE_LINK_NECK = "Also shows the Low Back Surgical Judgment badge";

// The note under the neck section heading of the surgeon page and above the neck results of Surgical
// Judgment Near You, one paragraph each. House-drafted from Dr. Ferree's points (December 19 and 24, 2026).
// The 355 and 4 are fixed text, counted on December 24, 2026: count them again after each yearly update.
export const CERVICAL_NOTE_TITLE = "About the neck numbers";

export const CERVICAL_NOTE: readonly string[] = [
  "The Cervical Decompression Badge compares a surgeon's published neck decompressions without fusion (63020, 63045, 63001 and 63015) with the same surgeon's neck fusions (22551, 22554 and 22600). In patients 65 and older, almost all U.S. and Scandinavian surgeons perform more ACDFs (anterior cervical discectomy and fusion) than motion-preserving neck procedures.",
  "In Medicare data, the decompression counts mostly reflect posterior laminectomy (63045). For 2019 to 2024, 355 surgeons have a published count for it, and only 4 have one for posterior foraminotomy (63020). CMS hides any yearly count under 11, which can leave smaller foraminotomy numbers out.",
  "Cervical Disc Replacement (TDR) is a separate badge, for information only. It lists a surgeon's published disc replacements (22856), which are not part of the decompression share. Few surgeons have one, because cervical disc replacement is mainly used in younger patients under 65.",
];

/** Above the neck results of Surgical Judgment Near You, after the groups are named (Dr. Ferree's order, December 24, 2026; compareNeckEntries in lib/bounds.ts). */
export const NECK_SORT_TEXT =
  "Within each group, surgeons with the highest minimum share of decompressions come first. If the shares are equal, the closer surgeon comes first, and at the same distance the one with more published decompressions. Surgeons with published disc replacements but no published decompressions are at the end of Partial Data, those with the most disc replacements first. Surgeons with a red neck badge are not in this list.";

// The search cards (Phase 5, December 23, 2026): the count's label and the link are Dr. Ferree's
// words; the line under each count, which says what it counts, is house-drafted. On Surgeons With High
// Procedure Counts that line is the chosen procedure's name.
export const CARD_COUNT_LABEL = "Procedure Experience Count";
export const CARD_COUNT_LOW_BACK = "Low back decompressions without fusion";
export const CARD_COUNT_NECK = "Neck decompressions without fusion";
export const CARD_PROFILE_LINK = "View Full Medicare Data & Ratio Breakdown";

/** Under the bars on the surgeon page when a count was hidden in at least one year. */
export const BOUNDS_NOTE =
  "Covers Original Medicare Part B only. CMS hides any count under 11, separately for each year and each CPT code. Here a year with no published count is counted as 0 to 10, so where CMS hid several codes, the actual total can be higher. The bars show the published counts.";

/** Above every list of search cards: what the count on a card leaves out (Phase 5, December 23, 2026). */
export const SEARCH_COUNTS_NOTE =
  "The count on each card adds up only the Original Medicare procedures CMS published, so the actual number can be higher.";

/** Region names on the surgeon page: the badge's first line and the section headings. */
export const REGION_TITLES = {
  lumbar: "Lumbar (low back)",
  cervical: "Cervical (neck)",
} as const;

/**
 * Under each group heading on the low back results of Surgical Judgment Near You. Plain words only:
 * the exact badge rules are in the How We Calculate section (content/how-to-read.ts, December 23, 2026).
 */
export const BADGE_GROUP_INTROS: Record<BadgeKind, string> = {
  motion_preserving:
    "In their published Medicare counts, these surgeons perform many more decompressions without fusion than fusions.",
  balanced:
    "These surgeons fall outside the Motion-Preserving Focus group, and their published counts do not show a fusion-heavy practice.",
  unclassified:
    "CMS hid some of these surgeons' yearly counts, so the published numbers are too incomplete to place them in a color group. Open a surgeon's page to read the year-by-year table.",
  fusion_heavy: "Ask about clinical focus such as trauma, tumor, or deformity.",
  low_volume: "CMS published no low back decompression or fusion counts for these surgeons in any year.",
};

/** The same on the neck results. Red and Low Medicare Volume are never in that list. */
export const NECK_BADGE_GROUP_INTROS: Partial<Record<BadgeKind, string>> = {
  motion_preserving:
    "In their published Medicare counts, a large share of these surgeons' neck procedures are decompressions without fusion.",
  balanced:
    "These surgeons perform a fair share of neck decompressions without fusion, but fall outside the Cervical Decompression Focus group.",
  unclassified:
    "CMS hid some of these surgeons' yearly counts, or published too few neck decompressions to place them in a color group. Open a surgeon's page to read the year-by-year table.",
};

// Top procedures list under the visual summary (Phase 2 specification: "Keep the top specific
// CPT procedure counts and the annual breakdown table beneath the visual summary").
// The short procedure names are house-drafted plain English, not the official CPT descriptions;
// where the first specification (December 13, 2026) named a code, its name is followed.
export const TOP_PROCEDURES_TITLE = "Top Procedures";

export const TOP_PROCEDURES_NOTE =
  "Each line adds up the Original Medicare services CMS published for one CPT code. A count above can combine several codes, and this list shows at most five. CMS leaves out a code in any year with fewer than 11 patients.";

export const TOP_PROCEDURES_NONE =
  "CMS did not publish a count for any single procedure code in this region for this surgeon. A code is published only in a year with 11 or more patients.";

export const CPT_NAMES: Record<string, string> = {
  "63030": "Lumbar laminotomy or microdiscectomy",
  "63047": "Lumbar laminectomy with facetectomy and foraminotomy",
  "63005": "Lumbar laminectomy, 1 or 2 levels",
  "63017": "Lumbar laminectomy, more than 2 levels",
  "22633": "Lumbar fusion, posterior and interbody combined",
  "22630": "Lumbar interbody fusion, from the back",
  "22612": "Lumbar posterior or posterolateral fusion",
  "22558": "Lumbar interbody fusion, from the front",
  "63020": "Posterior cervical foraminotomy or laminotomy",
  "63045": "Cervical laminectomy with facetectomy and foraminotomy",
  "63001": "Cervical laminectomy, 1 or 2 levels",
  "63015": "Cervical laminectomy, more than 2 levels",
  "22856": "Cervical disc replacement",
  "22551": "ACDF (anterior cervical discectomy and fusion)",
  "22554": "Anterior cervical fusion",
  "22600": "Posterior cervical fusion",
};

/** What each code group counts as on this page. */
export const CPT_GROUP_KINDS: Record<string, string> = {
  lumbar_decomp: "decompression without fusion",
  lumbar_fusion: "fusion",
  cervical_decomp: "decompression without fusion",
  cervical_fusion: "fusion",
  cervical_cdr: "disc replacement",
};
