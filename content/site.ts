// Site-wide wording. The homepage subheadline (MISSION) and the navigation labels are
// Dr. Ferree's (Phase 2 specification, December 17, 2026). Search cards and badges use the
// shared practice pattern rules in content/profile.ts and lib/bounds.ts (Milestone 5,
// December 18, 2026). The two single-code procedure choices (63030 and 63047) are Dr. Ferree's
// wording (Phase 3, December 19, 2026), and so is the procedure tab's name "Surgeons With High
// Procedure Counts" (Phase 4, December 20, 2026). The tab order, the first tab's name "Surgical
// Judgment Near You" and the homepage guide box are his (Phase 5, December 23, 2026).
//
// House style for every visible text: plain English, short sentences, no em dashes
// or en dashes, no hype words.

export const SITE_NAME = "Global Spine Evidence";

export const MISSION =
  "Global Spine Evidence is a free, independent public-interest initiative dedicated to helping patients, families, and clinicians make evidence-based spine care decisions based upon peer-reviewed randomized trials, international spine registries, and public CMS Medicare data.";

/** The second homepage paragraph, between the subheadline and the guide box (Dr. Ferree's words, December 29, 2026). */
export const HOME_BRIDGE =
  "Based on the world's best clinical trials and international spine registries, the evidence indicates that the best medical practice in most cases is to free pinched nerves without fusion. This website helps you find surgeons whose Medicare practice patterns reflect that motion-preserving approach, and who have the experience to guide your care. Each surgeon receives separate Surgical Judgment badges for the low back and the neck.";

// Under a year-by-year table: what "<11" means there.
export const SUPPRESSED_EXPLANATION =
  "\"<11\" means CMS left out every procedure code in that group for that year, because fewer than 11 patients had each one. Each code could be anywhere from 0 to 10 patients, and several codes together could cover more.";

// On the surgeon page.
export const CONTACT_CAVEAT =
  "Addresses and phone numbers come from Medicare records and can be out of date. Call the practice to confirm before you travel.";

export const NAV_ITEMS: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/", label: "Find a Surgeon" },
  { href: "/videos", label: "Videos" },
  { href: "/pocket-card", label: "Pocket Card" },
  { href: "/evidence", label: "Evidence Library" },
  { href: "/about", label: "About Global Spine Evidence" },
];

export const DATA_SOURCE_NAME = "CMS Medicare Physician & Other Practitioners";

// Used when the database cannot report which years it holds.
export const FALLBACK_YEARS_TEXT = "2019 to 2024";

/** The three searches in the order shown; the first is the one the homepage opens (December 23, 2026). */
export const SEARCH_TABS = [
  { key: "zip", label: "Surgical Judgment Near You" },
  { key: "procedure", label: "Surgeons With High Procedure Counts" },
  { key: "name", label: "Look Up a Surgeon by Name" },
] as const;

export type TabKey = (typeof SEARCH_TABS)[number]["key"];

export const RADIUS_OPTIONS = [10, 25, 50, 100, 300] as const;
export const DEFAULT_RADIUS = 50;
export const PAGE_SIZE = 100;

export const PROCEDURE_OPTIONS = [
  { key: "lumbar_decomp", label: "Lumbar Decompression Without Fusion" },
  { key: "lumbar_63030", label: "Lumbar Microdiscectomy / Laminotomy (63030)" },
  { key: "lumbar_63047", label: "Lumbar Laminectomy for Stenosis (63047)" },
  { key: "cervical_decomp", label: "Posterior Cervical Foraminotomy / Decompression" },
  { key: "cervical_cdr", label: "Cervical Disc Replacement" },
  { key: "acdf", label: "ACDF Neck Fusion" },
  { key: "lumbar_fusion", label: "Lumbar Spinal Fusion" },
] as const;

export type ProcedureKey = (typeof PROCEDURE_OPTIONS)[number]["key"];

/** Before the whole name of the chosen procedure, shown under the dropdown on phones. */
export const PROCEDURE_CHOICE_PREFIX = "Your choice:";

/**
 * Choices that count one CPT code on its own (Phase 3, December 19, 2026). Each is read from the
 * published per-code counts, among the surgeons its group's search returns.
 */
export const SINGLE_CODE_PROCEDURES: Partial<Record<ProcedureKey, { code: string; group: ProcedureKey }>> = {
  lumbar_63030: { code: "63030", group: "lumbar_decomp" },
  lumbar_63047: { code: "63047", group: "lumbar_decomp" },
};

/** The spine region each procedure choice belongs to. */
export const PROCEDURE_REGIONS: Record<ProcedureKey, "lumbar" | "cervical"> = {
  lumbar_decomp: "lumbar",
  lumbar_63030: "lumbar",
  lumbar_63047: "lumbar",
  cervical_decomp: "cervical",
  cervical_cdr: "cervical",
  acdf: "cervical",
  lumbar_fusion: "lumbar",
};

// The homepage guide box, directly between the subheadline and the three search tabs. Dr. Ferree's
// words (Phase 5, December 23, 2026), in place of the skill and judgment box and the "How to Use
// This Site" box. The space between "(Motion-Preserving Focus)" and "badge" was put back in the
// first rule, and the metro line has the 1 to 13 he gave later that morning, checked against the
// site's data before it went live (docs/phase-5-checks.md). "low back" was added to the second-opinion
// rule on December 24, 2026, when the neck got its own badge. The two rules read as he confirmed them on
// December 29, 2026, and the metro line became 1 to 16 with the green rule he chose that day
// (docs/milestone-10-checks.md).
/** The box's name for screen readers; it is not shown. */
export const HOME_GUIDE_LABEL = "How to choose a surgeon on this site";

export const GUIDE_RULES_TITLE = "Two Simple Rules";

export const GUIDE_RULES: ReadonlyArray<{ key: string; heading: string; body: string }> = [
  {
    key: "judgment",
    heading: "Conservative Surgical Judgment",
    body: "a Green low back (Motion-Preserving Focus) or neck (Cervical Decompression Focus) badge showing the surgeon favors freeing pinched nerves without fusion.",
  },
  {
    key: "experience",
    heading: "Technical Experience",
    body: "Look for higher procedure counts in your specific operation, because decades of surgical research link higher procedure experience with lower complication rates.",
  },
];

export const GUIDE_SEARCH_TITLE = "How to Search";

export const GUIDE_SEARCH_TEXT =
  "Start with Surgical Judgment Near You to see local surgeons who favor motion preservation. If you don't see your surgeon near the top of that list, select Look Up a Surgeon by Name to check their record.";

export const GUIDE_SECOND_OPINION_TITLE = "Second-Opinion Rule of Thumb";

export const GUIDE_SECOND_OPINION_TEXT =
  "If a surgeon with a Red (Fusion-Heavy) low back badge recommends a spinal fusion for routine stenosis or back pain, get a second opinion from a surgeon with a Green (Motion-Preserving Focus) low back badge before deciding. Across the top 25 U.S. metro areas, patients have 1 to 16 Green-badge low back surgeons within 50 miles of the city center.";

export const EVIDENCE_TYPES = [
  { key: "trial", label: "Clinical trial" },
  { key: "guideline", label: "Guideline" },
  { key: "review", label: "Systematic review" },
  { key: "other", label: "Other" },
] as const;
