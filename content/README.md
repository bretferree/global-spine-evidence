# Content files

These files hold the main public information, pocket-card questions, evidence editorial sections and search labels, so they can be changed without touching page code. Some form labels, instructions and messages are in the page and component files.
House style for our own drafted text: plain English, short sentences, no em dashes or en dashes, no hype words. Wording supplied directly by Dr. Ferree is kept as he wrote it.

| File | What it holds | Status |
|---|---|---|
| `site.ts` | Site name, mission paragraph, navigation, tab names, the decompression-focused label (`DECOMP_FOCUSED_LABEL`), radius and procedure options | DRAFT: mission paragraph and the decompression-focused label wait for Dr. Ferree's wording |
| `how-to-read.ts` | The "How to Read These Numbers" callout | DRAFT: awaiting Dr. Ferree's review. The Scandinavian benchmark figures are a placeholder sentence (`SCANDINAVIAN_BENCHMARK_TEXT`) until Dr. Ferree supplies them |
| `pocket-card.ts` | The five questions on the Pocket Card, optional "Why ask" notes, and which one the card highlights (`POCKET_CARD_HIGHLIGHTED_QUESTION`) | PARTIAL: Question #2 and its "Why ask" note updated from Dr. Ferree on December 16, 2026; Questions #1, #3 (highlighted hospital case-log request, shifted from #2), #4 and #5 remain drafts pending the rest of his wording |
| `evidence.ts` | Global Evidence Library intro, Annual Update Commitment, 5 Core Evidence Pillars, and Key Clinical Trials (NORDSTEN-DS citation) | Updated from Dr. Ferree on December 16, 2026 (additional studies and guidelines are managed via `/admin`) |
| `about.ts` | The About Dr. Ferree page, including the bottom Educational YouTube Channel & Social Links section (no scheduling/referral links or office phone numbers) | PARTIAL: bottom Educational YouTube Channel & Social Links section updated from Dr. Ferree on December 16, 2026; top bio paragraphs remain draft facts awaiting his full biography |
| `disclaimer.ts` | The Medical Disclaimer | Approved by Dr. Ferree on December 15, 2026, with his bullet on subspecialty case mix added |

The decompression-focused label has two other forms used in result rows: `DECOMP_FOCUSED_SHORT` and `DECOMP_FOCUSED_EXPLANATION`. Dr. Ferree's own example for this label was "Decompression-Focused (Fusions <11/yr — CMS Suppressed)". To switch, edit `DECOMP_FOCUSED_LABEL` and rebuild.
