// Medical Disclaimer. DRAFT for Dr. Ferree's approval (and legal review if he wants it).
// Written by the developer in plain English. Not yet approved wording.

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
      "CMS does not publish a count when fewer than 11 patients had a procedure code in a year. A count that is not published could be anywhere from 0 to 10, so it is not known.",
      "The files cover the years 2019 to 2024. Newer years are added when CMS publishes them.",
      "The counts may not show a surgeon's whole practice.",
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
