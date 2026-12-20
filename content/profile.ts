// Surgeon profile page: practice pattern badges and the surgical balance summary.
// The badge names, the ratio thresholds and the sub-labels are Dr. Ferree's wording and rules
// (Phase 2 specification, December 17, 2026), with the bounds counted at 10 for each hidden
// year, as he confirmed on December 18, 2026. The sentence templates in lib/bounds.ts follow
// his three example profile cards.

export const BADGE_TITLES = {
  low_volume: "Low Medicare Volume",
  motion_preserving: "Motion-Preserving Focus",
  balanced: "Balanced / Mixed Practice",
  fusion_heavy: "Fusion-Heavy Practice",
  unclassified: "Mixed / Unclassified Volume",
} as const;

export type BadgeKind = keyof typeof BADGE_TITLES;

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
  balanced_ratio: "Ratio between 1.5 : 1 and 2.9 : 1",
  balanced_ratio_bounded: "Lowest possible ratio of at least 1.5 : 1 and under 3.0 : 1",
  balanced_floor: (floor: string) => `Fusions <11 every year; at least ${floor} : 1 floor`,
  fusion_heavy: "Ratio < 1.5 : 1 — ask about clinical focus (e.g., trauma, tumor, deformity)",
  unclassified: "Partial CMS suppression — review year-by-year table.",
} as const;

export const SURGICAL_BALANCE_TITLE = "Surgical Balance";
export const PLAIN_SUMMARY_LABEL = "Plain-English Summary:";
export const BAR_DECOMP_LABEL = "Decompression Without Fusion";
export const BAR_FUSION_LABEL = "Spinal Fusion";
export const RATIO_LABEL = "Decompression-to-Fusion Ratio";

/** Under the low back badge at the top of the surgeon page. */
export const BADGES_NOTE =
  "The badge and numbers on this page describe public Medicare counts. They are not a rating of this surgeon.";

/** Above search results that show practice pattern badges (every search result since December 20, 2026). */
export const SEARCH_BADGES_NOTE =
  "The badges and numbers on this page describe public Medicare counts. They are not a rating of any surgeon.";

/** The spine regions that show a practice pattern badge: the low back only (Dr. Ferree, December 19, 2026). */
export const BADGE_REGIONS: readonly ("lumbar" | "cervical")[] = ["lumbar"];

/**
 * On neck search cards, the label before the surgeon's low back badge, so it is not taken for a
 * neck ratio (Dr. Ferree, December 20, 2026).
 */
export const LOW_BACK_BADGE_LABEL = "Low Back Practice Pattern:";

// Under the "About the neck numbers" note on the neck results of Find Motion-Preserving Surgeons
// Near You, and above the neck results of Surgeons With High Procedure Counts: why the low back
// badge is shown on neck cards. Dr. Ferree's words (December 20, 2026).
export const LOW_BACK_NOTE_TITLE = "Why we show each surgeon's Low Back Practice Badge here:";

export const LOW_BACK_NOTE =
  "Because almost all U.S. and Scandinavian surgeons perform more ACDFs than motion-preserving neck procedures in patients 65 and older, neck counts alone do not separate conservative practices from fusion-heavy ones. Showing each surgeon's Low Back Practice Pattern badge helps you identify surgeons who consistently favor motion preservation in the lumbar spine—a strong indicator of conservative, evidence-based surgical judgment across their entire spine practice.";

// The short cervical note under the neck section of the surgeon page and above the neck results of
// Find Motion-Preserving Surgeons Near You. House-drafted from Dr. Ferree's points (December 19, 2026),
// for him to reword at review.
export const CERVICAL_NOTE_TITLE = "About the neck numbers";

export const CERVICAL_NOTE =
  "In patients 65 and older, almost all U.S. and Scandinavian surgeons perform more ACDFs (anterior cervical discectomy and fusion) than motion-preserving neck procedures, because cervical disc replacement is mainly used in younger patients under 65. For that reason, practice pattern badges are shown for the low back only. In Medicare data, the combined count of posterior cervical decompressions (foraminotomy and laminectomy: 63020, 63045, 63001 and 63015) and cervical disc replacements (22856) is the clearest sign of a surgeon's experience with motion-preserving neck surgery.";

/** Neck results of Find Motion-Preserving Surgeons Near You (December 19, 2026). */
export const NECK_PCF_LABEL = "Posterior cervical decompressions (63020, 63045, 63001, 63015)";
export const NECK_CDR_LABEL = "Cervical disc replacements (22856)";
export const NECK_COMBINED_LABEL = "Combined";
export const NECK_SORT_TEXT =
  "Sorted by the combined published count of posterior cervical decompressions and cervical disc replacements, highest first, then by distance.";
export const NECK_COUNTS_NOTE =
  "The posterior cervical decompression, disc replacement and combined counts add up only the Original Medicare services CMS published for those codes in the active years. CMS leaves out a code in any year when fewer than 11 patients had it with that surgeon, and such a year adds nothing to these counts. The cervical ratio and fusion count on each card count each hidden year as 0 to 10.";

/** Under the bars on the surgeon page when a count was hidden in at least one year. */
export const BOUNDS_NOTE =
  "Covers Original Medicare Part B only. CMS hides any count under 11, separately for each year and each CPT code. Here a year with no published count is counted as 0 to 10, so where CMS hid several codes, the actual total can be higher. The bars show the published counts.";

/** Above search results when a shown surgeon has at least one hidden year. */
export const SEARCH_BOUNDS_NOTE =
  "Covers Original Medicare Part B only. CMS hides any count under 11, separately for each year and each CPT code. Here a year with no published count is counted as 0 to 10, so where CMS hid several codes, the actual total can be higher.";

/** Region labels shown on practice pattern badges (profile page and search cards). */
export const REGION_TITLES = {
  lumbar: "Lumbar (low back)",
  cervical: "Cervical (neck)",
} as const;

/** Plain-English descriptions for badge-grouped sections on Tab 2. */
export const BADGE_GROUP_INTROS: Record<BadgeKind, string> = {
  motion_preserving:
    "The calculated minimum ratio is at least 3.0 : 1. Surgeons also qualify with at least 60 published decompressions, no published fusion count in any active year and a calculated minimum ratio of at least 2.0 : 1.",
  balanced:
    "These surgeons fall outside the Motion-Preserving Focus group. They have a calculated minimum ratio of at least 1.5 : 1, or at least 30 published decompressions with no published fusion count in any active year.",
  unclassified:
    "Met the search criteria on published counts, with hidden years placing the calculated minimum ratio below 1.5 : 1. Open a surgeon's page to read the year-by-year table.",
  fusion_heavy:
    "Maximum possible ratio below 1.5 : 1. Ask about clinical focus such as trauma, tumor, or deformity.",
  low_volume:
    "No published decompression or fusion counts in any active year.",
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
