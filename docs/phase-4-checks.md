# Phase 4: checks

Prepared by: Thomas Darby
Date: December 20, 2026

This note covers the five Phase 4 items from your December 20 list, taking the "How procedure volume and ratio work together" bullet out of How to Read These Numbers, and Part 3 of your video series on the Videos page. All of it is on the `main` branch of your GitHub repository, which Vercel builds GlobalSpineEvidence.org from. Nothing changed in the database or in Vercel. I checked every change on a local copy of the site with the 2019 to 2024 CMS data and ran the full test suite on the final code.

## How to Spot Technical Skill + Conservative Surgical Judgment

The homepage now has your box directly between the subheadline and the How to Use This Site box, so it is the first thing a visitor reads after the mission paragraph. It has your title and your three points, each with its heading in bold: High Procedure Counts = Technical Expertise, Green Motion-Preserving Badge = Sound Judgment, and The Best Combination. It has a heavier blue border on a white background, so it stands apart from the How to Use This Site box just below it.

Your words are as you sent them, with two small typing fixes: a space before "badge" in "a green Motion-Preserving Focus badge", and no space after the opening parenthesis in "(≥ 3.0 : 1)", the same as in the How to Use This Site box.

The "How procedure volume and ratio work together" bullet is no longer in How to Read These Numbers. That box shows on every search tab and on each surgeon's profile page, so the bullet is gone from all of them. The box keeps its other four bullets and the Color Badge Legend.

## Surgeons With High Procedure Counts

The third search tab is now called Surgeons With High Procedure Counts. The new name shows on the tab itself, as the heading above its search form, and as the heading of the third bullet in the How to Use This Site box. Screen readers also announce its search form by the new name. The old name no longer appears anywhere on the site. The earlier milestone reports in the repository's `docs` folder keep the old name, since they record what was built on their dates, and so do a few comments in the database setup files, which visitors never see.

## Show only surgeons with published fusion counts

The checkbox is gone from Find Motion-Preserving Surgeons Near You, for both the low back and the neck. The search now always lists every surgeon who qualifies, including those whose yearly fusion counts CMS hid because they were under 11. If someone kept an old link or bookmark from a search with the box ticked, it now opens the full list.

## Low back badge on neck cards

Every neck card now shows the surgeon's low back badge after the label "Low Back Practice Pattern:". That covers every card in Find Motion-Preserving Surgeons Near You when Cervical (neck) is chosen, and the cards for ACDF Neck Fusion, Posterior Cervical Foraminotomy / Decompression and Cervical Disc Replacement in Surgeons With High Procedure Counts. The badge is the same one shown at the top of that surgeon's profile page, with its colored dot, its name and the short line under it (for example "Ratio ≥ 3.0 : 1"). A surgeon with no published low back counts shows the gray Low Medicare Volume badge, as on the profile page. The neck itself still has no badge, and the neck counts and ratio on each card are unchanged.

I have one question about the short line under the badge name on the neck cards. Some of those lines give the low back ratio (for example "Ratio < 1.5 : 1"), and the card's neck ratio shows a little further down. Would you like the neck cards to show only the badge name, without that line?

In your Cincinnati example, a neck search for ZIP code 45226 within 100 miles, the 16 cards now show 2 green, 1 yellow, 2 gray and 11 red low back badges, the same count you found by opening each profile one by one. Both gray badges in that list are Mixed / Unclassified Volume.

Your explanation, "Why we show each surgeon's Low Back Practice Badge here:", is in your words. On Find Motion-Preserving Surgeons Near You it sits in its own box right under the About the neck numbers note. The three neck procedures in Surgeons With High Procedure Counts don't show the About the neck numbers note, so there your explanation sits on its own above the cards. The low back badge at the top of each surgeon's profile page is unchanged.

Because the neck results now show badges, the line above them reads "The badges and numbers on this page describe public Medicare counts. They are not a rating of any surgeon.", the same as on the low back results.

## Pocket Card

Step 1's "What to Ask if Their Ratio Is Low" question now reads as you gave it, ending "or do you routinely fuse patients with standard spinal stenosis?". The card still prints on one page.

## Videos page: Part 3

Part 3, "Single-Level vs. Multilevel Spinal Fusion: The Domino Effect", now has its YouTube video on the Videos page in place of the "Releasing December 19, 2026" line, from the link you sent on December 20. It shows the same way as Parts 1 and 2: the video's picture, your description, a Watch on YouTube link that opens YouTube in a new tab, and a Play here button that plays it on the page. Parts 4 to 7 keep their release dates. The README now says that Parts 1 to 3 have their links, and that each later part goes in the same way as Parts 2 and 3.

## Tests

On the final code, TypeScript (`tsc --noEmit`), ESLint, 128 unit tests and 246 browser tests pass. The browser tests run at phone (390 pixels wide), iPad (820) and desktop (1280) widths, 82 tests at each size. They include accessibility scans, now also of the Cincinnati neck search and the three neck procedures, and new tests for the box on the homepage and where it sits, the new tab name, the checkbox being gone (an old link with it ticked opens the full list), the low back badge and its label on every neck card, your explanation under the About the neck numbers note, the Step 1 question, and Part 3's YouTube link, picture and Play here button in place of its release date. The unit tests check your callout box, the tab name, the badge label, your explanation and the Step 1 question against your wording, and Part 3's video ID and link.

I also checked a local build at widths from 320px to 1440px, the Videos page included (no sideways scrolling, smallest visible text 18px or larger, surgeon-name card links at least 44px tall). Side-by-side checks on 60 search cards matched their surgeon profile pages, including all 16 Cincinnati neck cards and 11 cards from the three neck procedures: the low back badge on each neck card is the same badge, with the same name and short line, as the one at the top of that surgeon's profile. Nothing changed in how the searches sort surgeons or add up their counts.
