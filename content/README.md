# Content files

These files hold the main public information, the Pocket Card, evidence editorial sections, the profile badges and search labels, so they can be changed without touching page code. Some form labels, instructions and messages are in the page and component files.
House style for our own drafted text: plain English, short sentences, no em dashes or en dashes, no hype words. Wording supplied directly by Dr. Ferree is kept as he wrote it.

| File | What it holds | Status |
|---|---|---|
| `site.ts` | Site name, homepage subheadline (`MISSION`), navigation, tab names, the decompression-focused label (`DECOMP_FOCUSED_LABEL`), radius and procedure options | Subheadline and navigation from Dr. Ferree's Phase 2 specification, December 17, 2026; DRAFT: the decompression-focused label waits for his wording |
| `how-to-read.ts` | The "How to Read These Numbers" callout | Scandinavian benchmarks bullet updated from Dr. Ferree on December 16, 2026; procedure volume and ratio bullet added from Dr. Ferree on December 17, 2026; the three Medicare data notes remain house-drafted |
| `videos.ts` | The 7-part "Spinal Fusion Myths" video series (header, intro, Parts 1 and 2 YouTube links, Parts 3 to 7 release dates) | Updated from Dr. Ferree on December 16, 2026; Part 7 description corrected on December 17, 2026 (additional videos can also be managed via `/admin`) |
| `pocket-card.ts` | The Shared Decision-Making Pocket Card: title, subtitle, intro, the five steps (Step 5, the case log request, is framed), the Red-Flag vs. Green-Flag checklist and the footer | Dr. Ferree's Phase 2 wording, December 17, 2026, with the four checklist rows from December 18, 2026 |
| `evidence.ts` | Global Evidence Library intro, Annual Update Commitment, 5 Core Evidence Pillars, and 6 Landmark Clinical Trials & National Spine Registries | Updated from Dr. Ferree on December 16, 2026; NORDSTEN-DS 5-year citation and "SSSS" corrected on December 17, 2026 (additional studies and guidelines are managed via `/admin`) |
| `about.ts` | About Global Spine Evidence: introduction, Our Mission & 5-Year Goal, Data & Methodology, Clinical Advisory & Educational Video Production (with the YouTube and LinkedIn links), Independence & Editorial Standards (no scheduling/referral links or office phone numbers) | Dr. Ferree's Phase 2 wording, December 17, 2026 |
| `profile.ts` | Surgeon profile: practice pattern badge names, colours and sub-labels, the bar labels, the ratio label and the notes under them, and the Top Procedures heading, note and plain procedure names (`CPT_NAMES`, `CPT_GROUP_KINDS`) | Badge names and sub-labels from Dr. Ferree's Phase 2 specification, December 17, 2026; the notes and the plain procedure names are house-drafted, following the code names in his first specification where it gives them |
| `disclaimer.ts` | The Medical Disclaimer | Approved by Dr. Ferree on December 15, 2026, with his bullet on subspecialty case mix added |

The decompression-focused label has two other forms used in result rows: `DECOMP_FOCUSED_SHORT` and `DECOMP_FOCUSED_EXPLANATION`. Dr. Ferree's own example for this label was "Decompression-Focused (Fusions <11/yr — CMS Suppressed)". To switch, edit `DECOMP_FOCUSED_LABEL` and rebuild.
