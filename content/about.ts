// About Global Spine Evidence page.
// Every text here is Dr. Ferree's wording from his Phase 2 specification (December 17, 2026),
// with the two Milestone 5 edits he confirmed on December 18, 2026: the Data & Methodology CPT
// list updated to match what the database counts (adding 63005, 63017, 63001, 63015 and 22554,
// removing 63081) and "patients under age 65" changed to "most patients under age 65". Only the
// full stop at the end of "Educational Purpose Only" was added. The fellowship sentence and the
// Transparency & Conflict-of-Interest Disclosure are from his Phase 5 list (December 23, 2026); the
// words before "Dr. Ferree completed" were kept from the earlier sentence. The page stays strictly
// educational, with no patient scheduling or referral links and no office phone numbers (his
// instruction of December 16, 2026).

export interface LabelledParagraph {
  label: string;
  body: string;
}

export const ABOUT_TITLE = "About Global Spine Evidence";

export const ABOUT_INTRO =
  "Global Spine Evidence is an independent, public-interest educational initiative dedicated to closing the gap between peer-reviewed clinical science and everyday spine care in the United States. We provide patients, families, clinicians, and policymakers with transparent surgical data and plain-language summaries of landmark clinical research.";

export const ABOUT_MISSION_TITLE = "Our Mission & 5-Year Goal";

export const ABOUT_MISSION_ITEMS: readonly LabelledParagraph[] = [
  { label: "Our Mission", body: "Empower patients and families—especially older adults—to make informed, evidence-based decisions before spine surgery by pairing public Medicare procedure data with international clinical benchmarks." },
  { label: "Our 5-Year Goal", body: "Reduce unnecessary U.S. spinal fusions by 50% over the next five years through transparent surgical practice data, peer-reviewed evidence summaries, and shared decision-making tools." },
];

export const ABOUT_MISSION_CONTEXT =
  "While U.S. and Scandinavian surgeons perform virtually identical rates of hip replacements and lumbar microdiscectomies per capita, U.S. surgeons perform 4x to 5x more spinal fusions overall—and 5x to 7x more lumbar fusions—than Sweden, Norway, and Denmark. Landmark randomized controlled trials and national spine registries demonstrate that for most patients with lumbar spinal stenosis or stable degenerative spondylolisthesis, decompression without fusion achieves equivalent long-term pain and function outcomes with fewer complications, faster recovery, and lower reoperation risk.";

export const ABOUT_METHODOLOGY_TITLE = "Data & Methodology";

export const ABOUT_METHODOLOGY_ITEMS: readonly LabelledParagraph[] = [
  { label: "Public CMS Medicare Claims Data", body: "All surgeon procedure counts and decompression-to-fusion ratios on GlobalSpineEvidence.org are derived directly from official, publicly available Centers for Medicare & Medicaid Services (CMS) Medicare Physician & Other Practitioners datasets (2019–2024), mapped to primary base CPT codes for decompression without fusion (63030, 63047, 63005, 63017, 63020, 63045, 63001, 63015) versus primary fusion procedures (22633, 22612, 22558, 22630, 22551, 22554, 22600). Add-on codes are excluded to prevent double-counting." },
  { label: "Patient Privacy (<11 Suppression)", body: "In accordance with federal CMS privacy standards, any procedure code performed on fewer than 11 Original Medicare beneficiaries in a calendar year is suppressed (<11). Where suppression occurs, Global Spine Evidence calculates exact mathematical bounds (minimum floors or ranges) rather than estimating missing values." },
  { label: "Scope & Clinical Context", body: "Dataset figures reflect Original Medicare Part B fee-for-service claims and do not include Medicare Advantage, commercial insurance, or most patients under age 65. Because surgeons at tertiary trauma, oncology, or complex spinal deformity centers appropriately perform higher rates of fusion, practice ratios should always be interpreted alongside a surgeon's clinical focus." },
  { label: "International Registry & Trial Benchmarks", body: "Reference benchmarks are anchored to Nordic national spine registries (Swespine, NORspine, DaneSpine, FinSpine) and multicenter randomized trials including NORDSTEN-DS and SSSS, where decompression-to-fusion ratios of 3.0 : 1 or higher reflect conservative, evidence-aligned surgical selection." },
  { label: "Annual Data Updates", body: "Global Spine Evidence updates its database annually following each June release of updated CMS Medicare claims files." },
];

export const ABOUT_ADVISORY_TITLE = "Clinical Advisory & Educational Video Production";

export const ABOUT_ADVISORY_PARAGRAPHS: readonly string[] = [
  "Bret A. Ferree, MD serves as Senior Clinical Advisor and Lead Video Educator for Global Spine Evidence. A board-certified orthopedic spine surgeon with 40 years of clinical experience, Dr. Ferree completed a spine fellowship at Tufts University with orthopedic and neurosurgical clinical faculty from both Harvard University and Tufts University, has treated more than 25,000 patients with complex neck and lower back disorders, and has performed over 7,000 spinal microsurgeries.",
  "Dr. Ferree contributed the clinical CPT methodology for the Medicare database and produced the initiative's educational video series to translate complex randomized trials, international registry findings, and surgical volume data into clear, accessible guidance for patients and families.",
];

export const ABOUT_YOUTUBE = {
  label: "Educational YouTube Channel",
  handle: "@DrBretFerree",
  site: "YouTube.com",
  href: "https://www.YouTube.com/@DrBretFerree",
} as const;

export const ABOUT_LINKEDIN = {
  label: "Professional Profile",
  displayUrl: "https://www.linkedin.com/in/bret-ferree-8509b5126/",
  href: "https://www.linkedin.com/in/bret-ferree-8509b5126/",
} as const;

export const ABOUT_INDEPENDENCE_TITLE = "Independence & Editorial Standards";

export const ABOUT_INDEPENDENCE_ITEMS: readonly LabelledParagraph[] = [
  { label: "Zero Commercial Influence", body: "Global Spine Evidence accepts no funding, sponsorship, or advertising from hospitals, surgical practices, medical device manufacturers, pharmaceutical companies, or health insurers." },
  { label: "No Paid Placements or Rankings", body: "Surgeons cannot pay to be listed, removed, or featured on GlobalSpineEvidence.org. Every clinician in the database appears solely on the basis of public CMS Medicare claims records." },
  { label: "Educational Purpose Only", body: "All data, summaries, and videos on this site are provided strictly for public education and shared decision-making. They do not constitute medical advice, clinical ratings, or endorsements of any individual surgeon or institution." },
  { label: "Transparency & Conflict-of-Interest Disclosure", body: "All surgeon profiles on GlobalSpineEvidence.org are generated automatically from public CMS Medicare claims files without manual curation or alteration. Senior Clinical Advisor Bret A. Ferree, MD appears in the dataset solely on the basis of his public Medicare claims records. Global Spine Evidence receives zero financial benefit from patient consultations or clinical referrals to any surgeon listed on this site." },
];
