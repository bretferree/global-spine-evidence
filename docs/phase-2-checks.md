# Phase 2: checks

Prepared by: Thomas Darby
Date: December 18, 2026

This note covers the Phase 2 changes from your list of December 17, with the checklist rows you sent on December 18. Every change is in the code on the `main` branch of your GitHub repository, and Vercel builds the live site from there. I checked each change on a local copy of the site with the CMS data for 2019 to 2024 and ran the automated tests on the final code.

## Navigation and homepage

- The menu has five links: Find a Surgeon, Videos, Pocket Card, Evidence Library and About Global Spine Evidence. Nominate a Surgeon is gone.
- The address /nominate, and any old link or bookmark to it, now opens the homepage. It is a permanent redirect, so search engines drop the old page.
- The nomination form itself has been taken out of the code. The nominations you received before are still listed on the admin page. If you added `RESEND_API_KEY`, `NOMINATION_INBOX` or `NOMINATION_FROM` in Vercel, the site no longer reads them and they can be deleted.
- The homepage text under the heading is your new subheadline, word for word.

## The three fixes

- The NORDSTEN-DS 5-year entry now cites: Kgomotso EL, Hellum C, Fagerland MW, et al. Decompression alone or with fusion for degenerative lumbar spondylolisthesis (Nordsten-DS): five year follow-up of a randomised, multicentre, non-inferiority trial. BMJ. 2024;386:e079771.
- "SSEP" is now "SSSS" in the Evidence Library and on the Pocket Card. "SSEP" no longer appears anywhere on the site.
- The Part 7 video description now ends "our bold 5-year goal to cut unnecessary U.S. spinal fusions by 50%."

## About Global Spine Evidence

The page has the new name in the menu and as its heading, and it uses your new copy word for word: the introduction, Our Mission & 5-Year Goal, Data & Methodology, Clinical Advisory & Educational Video Production, and Independence & Editorial Standards. The YouTube and LinkedIn links open in a new tab. There are no phone numbers or referral links. The sections are in the order of your Phase 2 copy, so Independence & Editorial Standards now comes after the YouTube and LinkedIn links.

## Pocket Card

- The card is now the Shared Decision-Making Pocket Card, with your text word for word: the five steps and the Quick Red-Flag vs. Green-Flag Checklist with its four rows. In the first row I only put back the space after "Caution Sign:".
- On screen the text stays large: the smallest text is 18px and the step headings are bigger.
- Printed, it has its own compact layout and fits on one US Letter page, black on white, with no menu, footer or button. About a tenth of the page is left free, so it still fits when other browsers lay out the text a little differently. The automated tests print it and check that the PDF has exactly one page.
- Step 5, the case log request, keeps the heavy black frame your first specification asked for. If you'd rather it look like the other steps, that is a one-line change.
- The old card's write-in lines for the doctor's name and date are not on the new card, because your new text doesn't include them and the page has no room left for them.

## Surgeon profiles

- Bounds: for each spine region, every year from 2019 to 2024 in which the surgeon has any published spine count is counted. A count CMS hid that year adds 0 to the minimum and 10 to the maximum, as you asked on December 18.
- Ratio: your display rules are used for the multi-year ratio and for each year in the Year-by-Year table: "X.X : 1" when both counts are published, "At least", "At most", a range, or "Not calculated (<11 in both categories)".
- Badges: your five badges with their names, colours and sub-labels sit under the surgeon's name, specialty, city, state and NPI, one for the low back and one for the neck, since the site keeps the two regions apart. The colour is also named in words for screen reader users. A short line under the badges says they describe public Medicare counts and are not a rating of the surgeon.
- Each region then shows the Surgical Balance: the plain-English summary, the two side-by-side bars (Decompression Without Fusion and Spinal Fusion, the larger one full width, a thin sliver for a count that is hidden every year) with the numbers written under each bar, and the ratio.
- Under that come the Top Procedures, the Multi-Year Combined Summary and the Year-by-Year table. The page didn't have a list for each CPT code before, so Top Procedures is new: up to five codes with each one's published count and the number of years CMS published it. The ratio tile moved out of the Multi-Year Combined Summary, as the ratio now sits in the visual summary above it.
- Your example for your own profile matches the live counts exactly: 194 decompressions without fusion (55, 42, 24, 32, 24, 17), fusions under 11 every year, "At least 3.2 : 1", Motion-Preserving Focus.

## Three things to check

1. Dr. Dinapoli's example. The fusion counts in your example card (25, 44, 13, 59, 52, total 193) are the "Published Total" column of his lumbar table, which adds decompressions and fusions together. His lumbar fusions are 25, 29, under 11, 39 and 37. From those, his page shows 63 to 73 decompressions without fusion, 130 to 140 fusions and a ratio of 0.45 : 1 to 0.56 : 1. The badge is the same, Fusion-Heavy Practice.
2. The CPT codes in the About page's Data & Methodology. Your new text lists 63030, 63047, 63020, 63045 and 63081 for decompression and 22633, 22612, 22558, 22630, 22551 and 22600 for fusion. The site counts the codes from your first specification: it also counts 63005, 63017, 63001, 63015 and 22554, and it does not count 63081. The About text is word for word as you sent it, so either the text or the counting can be changed to match.
3. The neck badge. Your badge rules apply as written to both regions. For the neck they give 1 Motion-Preserving, 8 Balanced and 1,403 Fusion-Heavy surgeons out of 5,246 (2,801 have Low Medicare Volume and 1,033 are Mixed / Unclassified), since ACDF is the main neck operation. The neck search on the homepage uses 1.5 : 1 rather than 3.0 : 1, but using that for the neck badge would only move about 50 surgeons. Options include keeping it as it is, showing a badge for the low back only, or using different neck thresholds you give me.

## Tests

On the final code, 97 unit tests and 219 browser tests pass. The browser tests run at phone (390 pixels wide), iPad (820) and desktop (1280) sizes, 73 at each size, including the accessibility scans of every public page and both example surgeon pages. At all three sizes the pages changed in Phase 2 don't scroll sideways, and their smallest text is 18px.
