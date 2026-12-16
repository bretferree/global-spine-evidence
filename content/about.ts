// About page.
// Top bio paragraphs are drafts using only facts Dr. Ferree supplied; full biography is pending.
// The bottom Educational YouTube Channel & Social Links section is Dr. Ferree's wording
// (December 16, 2026): strictly educational, with no patient scheduling/referral links
// or office phone numbers.

export const ABOUT_TITLE = "About Dr. Bret Ferree";

export const ABOUT_PARAGRAPHS: readonly string[] = [
  "Bret Ferree, MD, is a board-certified orthopedic spine surgeon with 40 years of experience.",
  "He founded GlobalSpineEvidence.org.",
  "The mission of the site is to help patients and their families, especially seniors, make informed, evidence-based decisions before spine surgery, using official public CMS Medicare data.",
  "The site is free. It is for education and does not recommend or rate any surgeon.",
];

export const ABOUT_BIO_PENDING = "Full biography to come from Dr. Ferree.";

export const ABOUT_LINKS_TITLE = "Educational YouTube Channel & Social Links";

export const ABOUT_YOUTUBE = {
  label: "YouTube Channel — Bret Ferree, MD",
  displayUrl: "www.YouTube.com/@DrBretFerree",
  href: "https://www.YouTube.com/@DrBretFerree",
  description:
    "Watch Dr. Ferree’s free, plain-English patient education videos covering non-operative treatments for lumbar disc herniations and spinal stenosis, stepped conservative care protocols, and motion-preserving surgical options for lumbar spinal stenosis.",
} as const;

export const ABOUT_LINKEDIN = {
  label: "LinkedIn Profile",
  displayUrl: "https://www.linkedin.com/in/bret-ferree-8509b5126/",
  href: "https://www.linkedin.com/in/bret-ferree-8509b5126/",
} as const;
