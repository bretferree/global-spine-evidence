// Site-wide wording. DRAFT: the mission text and the decompression-focused label
// are drafts awaiting Dr. Ferree's wording (see content/README.md).
//
// House style for every visible text: plain English, short sentences, no em dashes
// or en dashes, no hype words.

export const SITE_NAME = "Global Spine Evidence";

export const MISSION =
  "Global Spine Evidence is a free public-interest site by Bret Ferree, MD, a board-certified orthopedic spine surgeon with 40 years of experience. It helps patients and their families, especially seniors, make informed, evidence-based decisions before spine surgery. The numbers come from official public CMS Medicare data.";

// The one label for the group of surgeons whose fusion counts CMS hides.
// Change it here and it changes everywhere (search results, print view, tests read it too).
export const DECOMP_FOCUSED_LABEL =
  "Decompression-Focused (Fusions under 11 per code per year, CMS suppressed)";

// Short form used inside a result row where the ratio would normally be shown.
export const DECOMP_FOCUSED_SHORT = "Decompression-focused";

// One short line under the group heading.
export const DECOMP_FOCUSED_EXPLANATION =
  "These surgeons had at least 15 reported decompressions and no published fusion count in any year. CMS leaves out a fusion code for a year when fewer than 11 patients had it, and that includes none at all, so no ratio can be shown for them.";

export function numericGroupHeading(region: "lumbar" | "cervical"): string {
  const threshold = region === "lumbar" ? "3.0" : "1.5";
  return `Surgeons with a decompression-to-fusion ratio above ${threshold} : 1`;
}

// Under a year-by-year table: what "<11" means there.
export const SUPPRESSED_EXPLANATION =
  "\"<11\" means CMS left out every procedure code in that group for that year, because fewer than 11 patients had each one. Each code could be anywhere from 0 to 10 patients, and several codes together could cover more.";

// Above search results that show "Not published by CMS".
export const NOT_PUBLISHED_EXPLANATION =
  "\"Not published by CMS\" means CMS left out that count in every year, because fewer than 11 patients had each procedure code each year. The real number is not known, and it could be zero.";

// Under search results and on the surgeon page.
export const CONTACT_CAVEAT =
  "Addresses and phone numbers come from Medicare records and can be out of date. Call the practice to confirm before you travel.";

export const NAV_ITEMS: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/", label: "Find a Surgeon" },
  { href: "/videos", label: "Videos" },
  { href: "/pocket-card", label: "Pocket Card" },
  { href: "/evidence", label: "Evidence Library" },
  { href: "/nominate", label: "Nominate a Surgeon" },
  { href: "/about", label: "About Dr. Ferree" },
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
