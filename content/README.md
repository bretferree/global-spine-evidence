# Content files

These files hold the main public information, pocket-card questions, evidence editorial sections and search labels, so they can be changed without touching page code. Some form labels, instructions and messages are in the page and component files.
House style for our own drafted text: plain English, short sentences, no em dashes or en dashes, no hype words. Wording supplied directly by Dr. Ferree is kept as he wrote it.

| File | What it holds | Status |
|---|---|---|
| `site.ts` | Site name, mission paragraph, navigation, tab names, the decompression-focused label (`DECOMP_FOCUSED_LABEL`), radius and procedure options | DRAFT: mission paragraph and the decompression-focused label wait for Dr. Ferree's wording |
| `how-to-read.ts` | The "How to Read These Numbers" callout | Scandinavian benchmarks bullet updated from Dr. Ferree on December 16, 2026; procedure volume and ratio bullet added from Dr. Ferree on December 17, 2026; the three Medicare data notes remain house-drafted |
| `videos.ts` | The 7-part "Spinal Fusion Myths" video series (header, intro, Parts 1 and 2 YouTube links, Parts 3 to 7 release dates) | Updated from Dr. Ferree on December 16, 2026 (additional videos can also be managed via `/admin`) |
| `pocket-card.ts` | The five questions on the Pocket Card, "Why ask" notes, intro, and the highlighted hospital case-log question (`POCKET_CARD_HIGHLIGHTED_QUESTION`) | Updated from Dr. Ferree on December 16, 2026 (keeping the highlighted hospital case-log question as Question #3) |
| `evidence.ts` | Global Evidence Library intro, Annual Update Commitment, 5 Core Evidence Pillars, and 6 Landmark Clinical Trials & National Spine Registries | Updated from Dr. Ferree on December 16, 2026 (additional studies and guidelines are managed via `/admin`) |
| `nominate.ts` | Nominate a Surgeon page heading and introduction | Updated from Dr. Ferree on December 16, 2026 |
| `about.ts` | About Dr. Ferree biography, Training & Clinical Philosophy, Our 5-Year National Goal, and bottom Educational YouTube Channel & Social Links section (no scheduling/referral links or office phone numbers) | Updated from Dr. Ferree on December 16, 2026 |
| `disclaimer.ts` | The Medical Disclaimer | Approved by Dr. Ferree on December 15, 2026, with his bullet on subspecialty case mix added |

The decompression-focused label has two other forms used in result rows: `DECOMP_FOCUSED_SHORT` and `DECOMP_FOCUSED_EXPLANATION`. Dr. Ferree's own example for this label was "Decompression-Focused (Fusions <11/yr — CMS Suppressed)". To switch, edit `DECOMP_FOCUSED_LABEL` and rebuild.
