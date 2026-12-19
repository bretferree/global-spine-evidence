// Site-wide wording. The homepage subheadline (MISSION) and the navigation labels are
// Dr. Ferree's (Phase 2 specification, December 17, 2026). Search cards and badges use the
// shared practice pattern rules in content/profile.ts and lib/bounds.ts (Milestone 5,
// December 18, 2026).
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
  { key: "procedure", label: "Highest-Volume Surgeons by Procedure" },
] as const;

export type TabKey = (typeof SEARCH_TABS)[number]["key"];

export const RADIUS_OPTIONS = [10, 25, 50, 100, 300] as const;
export const DEFAULT_RADIUS = 50;
export const PAGE_SIZE = 100;

export const PROCEDURE_OPTIONS = [
  { key: "lumbar_decomp", label: "Lumbar Decompression Without Fusion" },
  { key: "cervical_decomp", label: "Posterior Cervical Foraminotomy / Decompression" },
  { key: "cervical_cdr", label: "Cervical Disc Replacement" },
  { key: "acdf", label: "ACDF Neck Fusion" },
  { key: "lumbar_fusion", label: "Lumbar Spinal Fusion" },
] as const;

export type ProcedureKey = (typeof PROCEDURE_OPTIONS)[number]["key"];

export const EVIDENCE_TYPES = [
  { key: "trial", label: "Clinical trial" },
  { key: "guideline", label: "Guideline" },
  { key: "review", label: "Systematic review" },
  { key: "other", label: "Other" },
] as const;
