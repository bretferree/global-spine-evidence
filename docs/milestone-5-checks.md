# Milestone 5: checks

Prepared by: Thomas Darby
Date: December 18, 2026

This note covers the Milestone 5 updates you asked for on December 18. All of it is on the `main` branch of your GitHub repository, which Vercel builds GlobalSpineEvidence.org from. No database migration or Vercel setting change is needed: both search tabs read the existing `surgeon_yearly_metrics` table directly and run the same calculation (`lib/bounds.ts`) and badge component (`components/PracticeBadge.tsx`) that the individual surgeon profile pages already use. I checked every change on a local copy of the site with the 2019 to 2024 CMS data (5,246 surgeons) and ran the full test suite on the final code.

## Find Motion-Preserving Surgeons Near You (Tab 2)

The search keeps today's exact list of qualifying surgeons, without dropping balanced or mixed practices. Across the full 2019 to 2024 dataset, that stays at 1,440 lumbar surgeons (272 Motion-Preserving Focus, 899 Balanced / Mixed Practice, 269 Mixed / Unclassified Volume) and 29 cervical surgeons (1 Motion-Preserving Focus, 8 Balanced / Mixed Practice, 20 Mixed / Unclassified Volume).

Every search card now shows the surgeon's exact practice pattern badge for the selected region, the same 2019 to 2024 decompression and fusion bounds (counting each hidden `<11` year as 0 to 10), the same ratio wording and qualifier ("Minimum possible floor" or "Lowest to highest possible" when years are hidden), and a line listing the active Medicare years and which years CMS published each count. When you open a surgeon's profile page from a search card, the badge, counts, and ratio wording match.

Results are sorted globally across all pages by badge group first: Motion-Preserving Focus (green), then Balanced / Mixed Practice (amber), then Mixed / Unclassified Volume (gray). Within each group, surgeons with the highest minimum ratio calculated under the 10-per-hidden-year rule (`D_min / F_max`) come first. Ties are settled by shortest distance, highest published decompression count, then NPI. Above the list, a summary line shows the badge breakdown for the search, and the page groups the results under each badge heading. I also updated the optional filter checkbox label to "Show only surgeons with published fusion counts" (preserving the existing `?numeric=1` link parameter), since cards now show bounded ratios rather than a pooled numeric ratio.

## Highest-Volume Surgeons by Procedure (Tab 3)

The procedure search keeps its existing highest-volume-first order (sorted by published count for the chosen procedure). Each card now matches the surgeon's profile for that spine region on the practice pattern badge, ratio wording and decompression and fusion bounds. A separate note lists the active Medicare years and explains which counts CMS published. Because cervical disc replacement (`22856`) is tracked separately from the decompression-to-fusion ratio, cervical procedure cards keep the note explaining that disc replacements are counted on their own, and surgeons with no published decompression or fusion counts in that region in any active year show the same Low Medicare Volume badge as on their profile page.

## About Global Spine Evidence

Both edits in Data & Methodology are in place, leaving the rest of the page unchanged:

- Under **Public CMS Medicare Claims Data**, the decompression list now reads `(63030, 63047, 63005, 63017, 63020, 63045, 63001, 63015)` and the fusion list reads `(22633, 22612, 22558, 22630, 22551, 22554, 22600)`, matching the 15 primary ratio codes the database counts and removing `63081`. Cervical disc replacement (`22856`) remains tracked separately outside the ratio, as before.
- Under **Scope & Clinical Context**, `"patients under age 65"` now reads `"most patients under age 65"`, matching the homepage disclaimer.

## Kept unchanged

As you confirmed on December 18, the Phase 1 database tables, CPT definitions, and surgeon figures were not recalculated or modified. Dr. DiNapoli's lumbar profile (`63 to 73` decompressions, `130 to 140` fusions, `0.45 : 1 to 0.57 : 1`, Fusion-Heavy Practice), the exact `3.0 : 1` badge threshold for both low back and neck, and the second Balanced rule formula (`30+` published decompressions with no published fusion count in any active year) are untouched.

## Tests

On the final code, TypeScript (`tsc --noEmit`), ESLint, 110 unit tests, and 222 browser tests pass. The browser tests run at phone (390 pixels wide), iPad (820), and desktop (1280) widths, 74 tests at each size, including accessibility scans across the search tabs, About page, and surgeon profiles.

I also checked a live local build across widths from 320px to 1440px (no sideways scrolling, smallest visible text 18px or larger, surgeon-name card links at least 44px tall, and no layout issues on any changed page). Side-by-side checks on 21 search cards across both search tabs and both spine regions, including cervical disc replacement with Low Medicare Volume, matched their individual profile pages with zero discrepancies. A full sweep over all 5,246 surgeons (10,492 region profiles) confirmed the badge totals, global Tab 2 sorting order, and clean formatting throughout.
