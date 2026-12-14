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
  "These surgeons reported at least 15 decompressions. CMS hides any fusion count under 11 patients, so no ratio can be shown for them.";

export function numericGroupHeading(region: "lumbar" | "cervical"): string {
  const threshold = region === "lumbar" ? "3.0" : "1.5";
  return `Surgeons with a decompression-to-fusion ratio above ${threshold} : 1`;
}

export const SUPPRESSED_EXPLANATION =
  "Fewer than 11 means CMS hides the count when it covers fewer than 11 patients, to protect privacy.";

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
  { key: "clinical_trial", label: "Clinical trial" },
  { key: "guideline", label: "Guideline" },
  { key: "systematic_review", label: "Systematic review" },
  { key: "other", label: "Other" },
] as const;
