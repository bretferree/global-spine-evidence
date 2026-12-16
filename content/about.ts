// About page.
// Biography, Training & Clinical Philosophy, Our 5-Year National Goal, and the bottom
// Educational YouTube Channel & Social Links section are Dr. Ferree's wording
// (December 16, 2026): strictly educational, with no patient scheduling/referral links
// or office phone numbers.

export const ABOUT_TITLE = "About Dr. Bret Ferree, MD";

export const ABOUT_BIOGRAPHY =
  "Bret A. Ferree, MD is a board-certified orthopedic spine surgeon in Cincinnati, Ohio with 40 years of clinical experience. Over his four-decade career, Dr. Ferree has personally evaluated and treated more than 25,000 patients with complex neck and lower back disorders and performed over 7,000 successful spinal microsurgeries—including more than 2,000 outpatient midline-preserving single- to multilevel lumbar microdecompressions (with a ~5%–6% long-term reoperation rate, the vast majority without fusion).";

export const ABOUT_PHILOSOPHY_TITLE = "Training & Clinical Philosophy";

export const ABOUT_PHILOSOPHY_ITEMS: ReadonlyArray<{ label: string; body: string }> = [
  {
    label: "Fellowship Training",
    body: "Dr. Ferree completed his advanced clinical spine fellowship working alongside leading neurosurgeons and orthopedic spine surgeons at Harvard University and Tufts University.",
  },
  {
    label: "Patient-First Philosophy",
    body: "Having worked closely with physical therapists, chiropractors, and primary care physicians for 40 years, Dr. Ferree emphasizes exhausting structured non-surgical care first—and when surgery is genuinely necessary, preserving natural spinal motion and avoiding unnecessary rods and screws whenever clinically appropriate.",
  },
  {
    label: "Our 5-Year National Goal",
    body: "Through GlobalSpineEvidence.org and his 7-part Spinal Fusion Myths educational series, Dr. Ferree aims to unite patients, families, primary care clinicians, physical therapists, employers, and policymakers to reduce unnecessary spinal fusions in the United States by 50% over the next five years—sparing tens of thousands of Americans from preventable repeat surgeries and saving $10B–$16B annually in direct surgical costs ($22B–$45B+ including lost wages, disability, and chronic care).",
  },
];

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
