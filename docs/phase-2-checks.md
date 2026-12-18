# Phase 2: checks

Prepared by: Thomas Darby
Date: December 18, 2026

This note covers the Phase 2 changes from your list of December 17, with the checklist rows you sent on December 18. All of it is on the `main` branch of your GitHub repository, which Vercel builds the live site from. I checked each change on a local copy of the site with the CMS data for 2019 to 2024, and ran the automated tests on the final code.

## Navigation and homepage

The menu now has five links: Find a Surgeon, Videos, Pocket Card, Evidence Library and About Global Spine Evidence. Nominate a Surgeon is gone, and /nominate, including any old link or bookmark to it, opens the homepage. It's a permanent redirect, so search engines will drop the old page.

I took the nomination form out of the code as well. The nominations you received before are still listed on the admin page. If you added `RESEND_API_KEY`, `NOMINATION_INBOX` or `NOMINATION_FROM` in Vercel, the site no longer reads them and you can delete them.

The text under the homepage heading is your new subheadline, word for word.

## The three fixes

The NORDSTEN-DS 5-year entry now cites: Kgomotso EL, Hellum C, Fagerland MW, et al. Decompression alone or with fusion for degenerative lumbar spondylolisthesis (Nordsten-DS): five year follow-up of a randomised, multicentre, non-inferiority trial. BMJ. 2024;386:e079771.

"SSEP" is now "SSSS" in the Evidence Library and on the Pocket Card, and "SSEP" doesn't appear anywhere else on the site. The Part 7 video description now ends "our bold 5-year goal to cut unnecessary U.S. spinal fusions by 50%", which matches the 5-year goal on the About page.

## About Global Spine Evidence

The page has its new name in the menu and as its heading, and it uses your new copy word for word, from the introduction through Our Mission & 5-Year Goal, Data & Methodology, Clinical Advisory & Educational Video Production, and Independence & Editorial Standards. The only thing I added is the full stop at the end of the last sentence. The YouTube and LinkedIn links open in a new tab, and there are no phone numbers or referral links. I kept the order of your Phase 2 copy, so Independence & Editorial Standards now comes after the YouTube and LinkedIn links.

## Pocket Card

The card is now the Shared Decision-Making Pocket Card, with your five steps and the Quick Red-Flag vs. Green-Flag Checklist and its four rows, all word for word. The only thing I touched was a missing space after "Caution Sign:" in the first row.

On screen the text stays large. The smallest text is 18px, and the step headings are bigger. On a phone, the checklist's two columns stay inside the card's frame. Printed, the card switches to its own compact layout and fits on one US Letter page, black on white, without the menu, footer or print button. The automated tests print it in Chrome's engine and check that the PDF has exactly one page, and in that test about 8% of the page stays free.

Step 5, the case log request, keeps the heavy black frame from your first specification. If you'd rather it looked like the other steps, that's a one-line change. I left out the old card's write-in lines for the doctor's name and the date, since your new text doesn't have them.

## Surgeon profiles

The bounds work the way you described. For each spine region, every year from 2019 to 2024 in which the surgeon has any published spine count is counted, and a count CMS hid that year adds 0 to the minimum and 10 to the maximum. Your display rules give the wording of the multi-year ratio and of each year's ratio in the Year-by-Year table: "X.X : 1" when both counts are published, otherwise "At least", "At most", a range, or "Not calculated (<11 in both categories)". A lower end is rounded down and an upper end up, so a minimum never shows higher than it is and a maximum never shows lower. That's why the lower end in your Dr. DiNapoli example, 63 ÷ 193 = 0.326, would show as 0.32 rather than 0.33. When a surgeon's years have a gap, the summary and the heading name the years, for example "2019 to 2021 and 2024", and the counts under the bars are given with their years.

Your five badges, with their names, colours and sub-labels, sit under the surgeon's name, specialty, city, state and NPI. Where a badge rests on a minimum or a range rather than an exact ratio, its sub-label says so, as your sample card does with "At least 2.0 : 1 floor". There is one badge for the low back and one for the neck, because the site keeps the two regions apart. Each badge also names its colour in words for screen reader users, and a short line under the badges says they describe public Medicare counts and are not a rating of the surgeon.

Each region then opens with the Surgical Balance: the plain-English summary, the two side-by-side bars for Decompression Without Fusion and Spinal Fusion with the numbers written under each bar, and the ratio. The larger bar is full width, and a count hidden every year shows as a thin sliver. The bar lengths use the published counts, so a hidden year never makes one bar look longer than the published numbers show. Under that come the Top Procedures, the Multi-Year Combined Summary and the Year-by-Year table. The page had no list for each CPT code before, so Top Procedures is new. It shows up to five codes, each with its published count and the number of years CMS published it, and the procedure names are based on the code names in your first specification. The ratio tile has moved out of the Multi-Year Combined Summary, since the ratio now sits in the visual summary above it.

Your example card for your own profile matches the live counts exactly: 194 decompressions without fusion (55, 42, 24, 32, 24, 17), fusions under 11 every year, "At least 3.2 : 1" and Motion-Preserving Focus.

## Three things to check

1. Dr. DiNapoli's example. The fusion counts in your example card (25, 44, 13, 59, 52, total 193) are the "Published Total" column of his lumbar table, which adds decompressions and fusions together. His published lumbar fusions are 25, 29, under 11, 39 and 37. Using those and your hidden-year rule, his page shows 63 to 73 decompressions without fusion, 130 to 140 fusions and a ratio of 0.45 : 1 to 0.57 : 1. The badge comes out the same, Fusion-Heavy Practice.
2. The About page's Data & Methodology. Your new text lists 63030, 63047, 63020, 63045 and 63081 for decompression and 22633, 22612, 22558, 22630, 22551 and 22600 for fusion. The site counts the codes from your first specification, which add 63005, 63017, 63001, 63015 and 22554 and leave out 63081. The About text is as you sent it, so either the text or the counting can be changed to match. In the same section, the Scope sentence says the figures don't include patients under age 65. Original Medicare also covers some people under 65, for example after two years of disability benefits, and the CMS files include them, which is why the site's disclaimer says "most patients under 65". I kept your sentence as written.
3. The neck badge. Your badge rules apply to both regions. For the neck, out of 5,246 surgeons, they give 1 Motion-Preserving, 8 Balanced and 1,403 Fusion-Heavy, with 2,801 at Low Medicare Volume and 1,033 Mixed / Unclassified. The neck search on the homepage uses a ratio above 1.5 : 1 rather than 3.0 : 1. Lowering only the green threshold to 1.5 for the neck badge would change none of these badges. Lowering the Balanced threshold to 0.75 as well would move 52 surgeons into Balanced, 36 from Fusion-Heavy and 16 from Mixed / Unclassified. You could keep it as it is, show a badge for the low back only, or give me different neck thresholds. One more point on the badges: your second Balanced rule (30 or more decompressions, fusions under 11 every year) has "floor 1.0 : 1 to 1.9 : 1" in brackets. I applied the rule as its formula reads, so 10 surgeons whose floor is under 1.0 (6 for the low back, 4 for the neck) show Balanced. If the floor is meant as a condition, they would show Mixed / Unclassified Volume instead.

## Tests

On the final code, 104 unit tests and 219 browser tests pass. The browser tests run at phone (390 pixels wide), iPad (820) and desktop (1280) sizes, 73 at each size, and include accessibility scans of every public page and both example surgeon pages. At all three sizes, the homepage, both example surgeon pages, the Pocket Card, About and the Evidence Library don't scroll sideways, and the smallest text on them is at least 18px.
