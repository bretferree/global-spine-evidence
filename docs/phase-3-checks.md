# Phase 3: checks

Prepared by: Thomas Darby
Date: December 19, 2026

This note covers the Phase 3 updates you asked for on December 19. All of it is on the `main` branch of your GitHub repository, which Vercel builds GlobalSpineEvidence.org from. No database migration or Vercel setting change is needed: the new search choices read the existing `surgeon_cpt_yearly` table and the existing procedure search. I checked every change on a local copy of the site with the 2019 to 2024 CMS data (5,246 surgeons) and ran the full test suite on the final code.

## How to Use This Site

The homepage now has a "How to Use This Site" box directly above the three search tabs. It lists your three points in your words, each headed by the name of its tab: Look Up a Surgeon by Name, Find Motion-Preserving Surgeons Near You, and Highest-Volume Surgeons by Procedure.

Two of the bullets describe something the site does a little differently, so I kept your words until you decide:

- The first bullet mentions comparing surgeons side by side. The name search lists the matching surgeons with a link to each profile page; the site has no page that puts two surgeons side by side, so a visitor compares them by opening their profiles one after another.
- The third bullet suggests pairing high counts with a green badge, and its examples include ACDF and Posterior Cervical Foraminotomy, which no longer show badges.

Would you like to change either bullet, or keep them as they are?

## Color Badge Legend

A "Color Badge Legend" now sits at the end of "How to Read These Numbers", so it appears with that box on every search results page and surgeon profile. A short line above it says the badges are shown for the low back (lumbar) only. It has four lines, each with its colored dot:

- Green, Motion-Preserving Focus: your wording.
- Yellow, Balanced / Mixed Practice: your wording.
- Red, Fusion-Heavy Practice: "Performs fewer than 1.5 decompressions alone for every 1 fusion (< 1.5 : 1)", followed by your note about surgeons who treat trauma, tumors, or severe deformity.
- Gray, Low Medicare Volume or Mixed / Unclassified Volume: "Too few Original Medicare cases to calculate a ratio (Low Medicare Volume), or years CMS hid (counts under 11) leave the ratio too uncertain to place in a color group (Mixed / Unclassified Volume)."

For screen-reader users, the Balanced / Mixed Practice badge is now announced as "yellow" instead of "amber", to match the legend.

Your yellow line is shown in your words, and two things behind the yellow badge are not in it. First, when CMS hid some counts, a surgeon's ratio is a range, and the yellow badge goes by the lowest ratio in that range. So a yellow badge can sit beside a range that reaches 3.0 : 1 or higher (300 of the 1,318 yellow low back badges do, for example 2.90 : 1 to 12.00 : 1, and another 456 show "At least" with no upper end), and nine yellow surgeons have a lowest ratio between 2.9 and 3.0. Second, the second Balanced rule also gives a yellow badge: 30 or more published decompressions, with no fusion count published in any active year (so each of those years could be anywhere from 0 to 10). Across the full dataset, 149 of the 1,318 yellow low back badges come from that rule. Would you like a short sentence after your yellow line that covers both? For example: "When CMS hid some counts, the badge goes by the lowest ratio those counts allow. Surgeons with at least 30 published decompressions and no published fusion count in any year also get this badge, unless they qualify for green."

## Highest-Volume Surgeons by Procedure

The procedure list now has two more choices, placed right after the combined Lumbar Decompression Without Fusion option:

- Lumbar Microdiscectomy / Laminotomy (63030)
- Lumbar Laminectomy for Stenosis (63047)

Each one lists surgeons by their published 2019 to 2024 count for that single code, highest first, then by distance. The card shows that count. When the surgeon's profile lists the code under "Top Procedures", the two figures match. Low back cards keep their practice pattern badge. Nationwide, 872 surgeons have a published 63030 count and 4,647 have a published 63047 count. The combined option works as before. On a phone, where the closed dropdown cuts long procedure names short, the whole name of the chosen procedure is also shown under it, for example "Your choice: Lumbar Laminectomy for Stenosis (63047)".

## Neck badges removed

The green, yellow, and red practice pattern badges no longer appear for the neck:

- On surgeon profile pages, the badge area shows the low back badge only, and the Cervical (neck) section has no badge.
- On Find Motion-Preserving Surgeons Near You, the neck cards have no badge.
- On Highest-Volume Surgeons by Procedure, the cards for Posterior Cervical Foraminotomy / Decompression, ACDF Neck Fusion, and Cervical Disc Replacement have no badge.

The plain-English summary, the counts, the ratio, and the yearly table are unchanged on the profile, and the neck cards keep their counts and ratio.

## Find Motion-Preserving Surgeons Near You: Neck

The neck list now includes every surgeon within the chosen distance who has a published count for posterior cervical decompression (63020, 63045, 63001, 63015) or cervical disc replacement (22856). It is sorted by the combined count of the two, highest first, then by distance. Each card shows the posterior cervical decompression count, the cervical disc replacement count, and the combined count, followed by the cervical decompression-to-fusion ratio and the cervical fusion count. A count CMS did not publish in any active year shows as "Not published by CMS". The line above the list states the sort order, and the checkbox "Show only surgeons with published fusion counts" still works. A note above the list explains that the two procedure counts and the combined count add up only what CMS published, while the ratio and fusion count on each card count each hidden year as 0 to 10.

Because the list now follows these counts rather than the old ratio rule, it is much longer: 442 surgeons nationwide (407 with posterior cervical decompressions, 39 with disc replacements, 4 with both), compared with 29 before. For example, within 50 miles of Cincinnati (45202) it shows 6 surgeons, and within 300 miles it shows 69.

## Note about the neck numbers

A short note, "About the neck numbers", now appears at the top of the Cervical (neck) section on each surgeon profile and above the neck search results. I wrote it from the points in your message, and you can change any of its wording:

> In patients 65 and older, almost all U.S. and Scandinavian surgeons perform more ACDFs (anterior cervical discectomy and fusion) than motion-preserving neck procedures, because cervical disc replacement is mainly used in younger patients under 65. For that reason, practice pattern badges are shown for the low back only. In Medicare data, the combined count of posterior cervical decompressions (foraminotomy and laminectomy: 63020, 63045, 63001 and 63015) and cervical disc replacements (22856) is the clearest sign of a surgeon's experience with motion-preserving neck surgery.

## Kept unchanged

The database tables, CPT definitions, surgeon figures, and badge thresholds are unchanged. The low back search near you keeps its qualifying surgeons, badge order, and sorting from Milestone 5. Surgeon profile pages keep their low back badge, counts, and yearly tables.

## Tests

On the final code, TypeScript (`tsc --noEmit`), ESLint, 124 unit tests, and 231 browser tests pass. The browser tests run at phone (390 pixels wide), iPad (820), and desktop (1280) widths, 77 tests at each size. They include accessibility scans and new tests for the How to Use box, the legend, the two new procedure choices and the full procedure name under the dropdown on a phone, the neck list order, and the neck pages without badges.

I also checked a local build at widths from 320px to 1440px (no sideways scrolling, smallest visible text 18px or larger, surgeon-name card links at least 44px tall). Side-by-side checks on 39 search cards matched their surgeon profile pages, including the new single-code counts and the neck counts. Forty searches (the neck list with and without the checkbox, and the two new procedure choices, at ten ZIP code and distance pairs), 3,127 result rows in all, matched the order and counts calculated directly from the database. On seven sample searches, the same build reading your live database matched the local copy on the result headings, the order of the surgeons, their published procedure or combined counts, and the number of badges. Your own profile page showed the same single badge with both databases.
