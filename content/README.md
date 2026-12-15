# Content files

These files hold the main public information, pocket-card questions and search labels, so they can be changed without touching page code. Some form labels, instructions and messages are in the page and component files.
House style: plain English, short sentences, no em dashes or en dashes, no hype words.

| File | What it holds | Status |
|---|---|---|
| `site.ts` | Site name, mission paragraph, navigation, tab names, the decompression-focused label (`DECOMP_FOCUSED_LABEL`), radius and procedure options | DRAFT: mission paragraph and the decompression-focused label wait for Dr. Ferree's wording |
| `how-to-read.ts` | The "How to Read These Numbers" callout | DRAFT: awaiting Dr. Ferree's review. The Scandinavian benchmark figures are a placeholder sentence (`SCANDINAVIAN_BENCHMARK_TEXT`) until Dr. Ferree supplies them |
| `pocket-card.ts` | The five questions on the Pocket Card, and which one the card highlights (`POCKET_CARD_HIGHLIGHTED_QUESTION`) | DRAFT: awaiting Dr. Ferree's approval of the questions |
| `about.ts` | The About page | DRAFT: only the facts Dr. Ferree gave. The full biography is to come from Dr. Ferree |
| `disclaimer.ts` | The Medical Disclaimer | Approved by Dr. Ferree on December 15, 2026, with his bullet on subspecialty case mix added |

The decompression-focused label has two other forms used in result rows: `DECOMP_FOCUSED_SHORT` and `DECOMP_FOCUSED_EXPLANATION`. Dr. Ferree's own example for this label was "Decompression-Focused (Fusions <11/yr — CMS Suppressed)". To switch, edit `DECOMP_FOCUSED_LABEL` and rebuild.
