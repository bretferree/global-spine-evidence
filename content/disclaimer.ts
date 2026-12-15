// Medical Disclaimer. Approved by Dr. Ferree on December 15, 2026, with his bullet on subspecialty case mix added.
// He may still have it reviewed by a lawyer before launch.

export const DISCLAIMER_TITLE = "Medical Disclaimer";

export const DISCLAIMER_SECTIONS: ReadonlyArray<{
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}> = [
  {
    heading: "For education only",
    paragraphs: [
      "Global Spine Evidence is for education only. Nothing on this site is medical advice. It does not replace a visit with your own doctor.",
    ],
  },
  {
    heading: "Not a referral or an endorsement",
    paragraphs: [
      "Listing a surgeon on this site is not a referral and not an endorsement. We do not rate, rank for quality, or recommend any surgeon. A number on this site says nothing about how skilled or caring a surgeon is.",
    ],
  },
  {
    heading: "Where the numbers come from, and their limits",
    paragraphs: [
      "The numbers come from public Medicare files published by CMS (the Centers for Medicare & Medicaid Services). They have limits you should know about.",
    ],
    bullets: [
      "The files cover Original Medicare Part B only. They leave out Medicare Advantage, private insurance, and most patients under 65.",
      "The counts come from each surgeon's own Part B claims for the spine operations we track, done in a hospital or surgery center.",
      "CMS leaves out a procedure code when fewer than 11 Medicare patients had that procedure with a particular surgeon in a year. That could mean zero to ten patients for each code. We cannot tell how many procedures were left out altogether.",
      "The bottom of each page shows which years are included. New Medicare data appears here after the yearly update has been reviewed and published.",
      "The counts may not show a surgeon's whole practice.",
      "Surgeons who specialize in spinal trauma, tumors, infections, or severe spinal deformities naturally perform a higher proportion of spinal fusions than surgeons treating routine degenerative conditions.",
    ],
  },
  {
    heading: "Talk to your own doctor",
    paragraphs: [
      "Use this site to prepare good questions. Talk to your own doctor before you make any decision about surgery.",
    ],
  },
  {
    heading: "Emergencies",
    paragraphs: [
      "If you think you are having a medical emergency, call 911 now. Do not use this site.",
    ],
  },
];
