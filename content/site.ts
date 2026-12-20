// Site-wide wording. The homepage subheadline (MISSION) and the navigation labels are
// Dr. Ferree's (Phase 2 specification, December 17, 2026). Search cards and badges use the
// shared practice pattern rules in content/profile.ts and lib/bounds.ts (Milestone 5,
// December 18, 2026). The "How to Use This Site" box and the two single-code procedure
// choices (63030 and 63047) are Dr. Ferree's wording (Phase 3, December 19, 2026). The skill
// and judgment box above it and the procedure tab's name "Surgeons With High Procedure Counts"
// are his wording (Phase 4, December 20, 2026).
//
// House style for every visible text: plain English, short sentences, no em dashes
// or en dashes, no hype words.

export const SITE_NAME = "Global Spine Evidence";

export const MISSION =
  "Global Spine Evidence is a free, independent public-interest initiative dedicated to helping patients, families, and clinicians make evidence-based spine care decisions using peer-reviewed randomized trials, international spine registries, and public CMS Medicare data.";

// Under a year-by-year table: what "<11" means there.
export const SUPPRESSED_EXPLANATION =
  "\"<11\" means CMS left out every procedure code in that group for that year, because fewer than 11 patients had each one. Each code could be anywhere from 0 to 10 patients, and several codes together could cover more.";

// Under search results and on the surgeon page.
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

export const SEARCH_TABS = [
  { key: "name", label: "Look Up a Surgeon by Name" },
  { key: "zip", label: "Find Motion-Preserving Surgeons Near You" },
  { key: "procedure", label: "Surgeons With High Procedure Counts" },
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

// The skill and judgment box, directly between the homepage subheadline and the "How to Use
// This Site" box. Dr. Ferree's words (December 20, 2026), with the space after "Focus" before
// "badge" put back and the stray space in "( ≥ 3.0 : 1)" removed, as on the How to Use box.
export const SKILL_JUDGMENT_TITLE = "How to Spot Technical Skill + Conservative Surgical Judgment";

export const SKILL_JUDGMENT_ITEMS: ReadonlyArray<{ key: string; heading: string; body: string }> = [
  {
    key: "counts",
    heading: "High Procedure Counts = Technical Expertise",
    body: "Published surgical research consistently links higher procedure counts with lower complication rates and refined technical execution. On this site, high procedure counts are a data-based measure of surgical experience—not an assembly-line practice.",
  },
  {
    key: "badge",
    heading: "Green Motion-Preserving Badge = Sound Judgment",
    body: "Some spine operations preserve natural motion (decompression alone), while others permanently lock spinal joints (fusion). Surgeons who favor motion-preserving procedures—performing at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1)—earn a green Motion-Preserving Focus badge.",
  },
  {
    key: "combination",
    heading: "The Best Combination",
    body: "Look for surgeons with high procedure counts in your specific operation, particularly paired with a green motion-preserving badge.",
  },
];

// "How to Use This Site" box, directly above the three search tabs. Dr. Ferree's words
// (December 19, 2026; the first and third bullets as he updated them on December 20, 2026);
// each heading is the name of its tab (the third renamed on December 20, 2026).
export const HOW_TO_USE_TITLE = "How to Use This Site";

export const HOW_TO_USE_ITEMS: ReadonlyArray<{ tab: TabKey; heading: string; body: string }> = [
  {
    tab: "name",
    heading: "Look Up a Surgeon by Name",
    body: "Choose this tab to check a specific surgeon's Medicare track record or open multiple surgeon profiles one after another to compare them.",
  },
  {
    tab: "zip",
    heading: "Find Motion-Preserving Surgeons Near You",
    body: "Choose this tab if you want a surgeon who follows the world's best-evidence guidelines on decompression alone vs. fusion—for example, if you have been told you need surgery for lumbar spinal stenosis, especially with degenerative spondylolisthesis. As explained in How to Read These Numbers and our videos, look for surgeons who perform substantially more decompressions alone than fusions (≥ 3.0 : 1).",
  },
  {
    tab: "procedure",
    heading: "Surgeons With High Procedure Counts",
    body: "Choose this tab if you want a surgeon highly skilled in a specific procedure—for example, if you have been told you need surgery for a herniated disc or spinal stenosis, check Lumbar Microdiscectomy, Lumbar Laminectomy, ACDF, or Posterior Cervical Foraminotomy (PCF). Look for high procedure counts—and for low back procedures, look for a green motion-preserving badge.",
  },
];

export const EVIDENCE_TYPES = [
  { key: "trial", label: "Clinical trial" },
  { key: "guideline", label: "Guideline" },
  { key: "review", label: "Systematic review" },
  { key: "other", label: "Other" },
] as const;
