# Milestone 9: checks

Prepared by: Thomas Darby
Date: December 24, 2026

This note covers the two neck badges and the other changes in your December 24 messages. All of it is on the `main` branch of your GitHub repository, which Vercel builds GlobalSpineEvidence.org from. Nothing changed in the database or in Vercel. The low back badges, and the order of the low back search, are the same as before.

## The badges nationwide

I counted these on the live database on December 24, 2026, over all 5,246 surgeons, with your final rules. They cover Original Medicare Part B for 2019 to 2024, and they match the numbers in my quote.

| Cervical Decompression Badge | Surgeons | Share |
| --- | --- | --- |
| Green: Cervical Decompression Focus | 48 | 0.9% |
| Yellow: Balanced / Selective Cervical Practice | 89 | 1.7% |
| Red: Fusion-Predominant Cervical Practice | 59 | 1.1% |
| Gray: Partial Data | 2,260 | 43.1% |
| Gray: Low Medicare Volume | 2,790 | 53.2% |
| All surgeons in the database | 5,246 | 100% |

The Cervical Disc Replacement (TDR) badge is on 39 surgeons, with 11 to 163 published cases each. It is blue with no colored dot, so it doesn't look like a rating.

## Where they are

Every profile page has the low back badge and the neck badge side by side (one above the other on a phone), with the TDR badge under the neck badge where there is one. A red badge has its own Next Step directly under it, so the 46 surgeons who are Red for both have two.

Neck cards show the neck badge and, where there is one, the TDR badge. That applies to Surgical Judgment Near You and to the three neck procedures in Surgeons With High Procedure Counts. The low back badge and your explanation of it are off those cards. A line above the results reads "Open any surgeon's full profile page to also see their Low Back Surgical Judgment badge." and the profile link on each card adds "Also shows the Low Back Surgical Judgment badge".

The count on the neck cards in Surgical Judgment Near You was still decompressions and disc replacements combined when I sent you this note. After your reply later on December 24 I changed it to published decompressions alone. Surgeons who are in the list only for disc replacements now read "Not published by CMS", with their number in the TDR badge.

## The neck list in Surgical Judgment Near You

It runs Green, Yellow, Partial Data, each under its own heading like the low back list. Within a group, the highest minimum decompression share comes first, then the shortest distance, then the highest decompression count. Surgeons who are in the list only for disc replacements, with no published decompressions, are at the bottom of Partial Data with their TDR badge, sorted by TDR count and then distance, as you asked in your latest message. There are 34 of them nationwide. Red neck surgeons are left out, which takes the list from 442 surgeons nationwide to 426. They are still in the high procedure counts lists and in the name search. If the only neck surgeons nearby are Red, the page says the list leaves them out and offers a wider search.

Three results you may notice:

- Dr. Harpring, the example in the name search, is Partial Data for the neck and is now 3rd of 4 in the neck list around Louisville (40202, 50 miles), down from 1st. At 100 miles he's 6th of 12, down from 2nd. The surgeons above have a Yellow badge or a higher minimum share.
- Your Cincinnati neck search (45226, 100 miles) still gives 16 surgeons, now 1 Green, 2 Yellow and 13 Partial Data.
- Your own neck badge is Low Medicare Volume, because CMS published no neck count for you in any year. Your low back badge is still Green.

## Wording for you to check

You gave me the points for these and I wrote the sentences, so please change anything you'd say differently.

The Next Step under a red neck badge:

> If a surgeon with a Fusion-Predominant Cervical Practice badge has recommended a cervical (neck) fusion, and you do not have spinal trauma, a tumor, or severe deformity, consider getting a second opinion from a surgeon with a Green or Yellow neck badge (Cervical Decompression Focus or Balanced / Selective Cervical Practice). Choose Cervical (neck) in the Surgical Judgment Near You tab, and open the surgeon's profile page to check their low back badge as well. If no surgeon with a Green or Yellow neck badge comes up nearby, search again with a larger travel radius.

The link in it opens the tab with Cervical (neck) already chosen.

About the neck numbers, above the neck results and in the neck section of every profile:

> The Cervical Decompression Badge compares a surgeon's published neck decompressions without fusion (63020, 63045, 63001 and 63015) with the same surgeon's neck fusions (22551, 22554 and 22600). In patients 65 and older, almost all U.S. and Scandinavian surgeons perform more ACDFs (anterior cervical discectomy and fusion) than motion-preserving neck procedures.
>
> In Medicare data, the decompression counts mostly reflect posterior laminectomy (63045). For 2019 to 2024, 355 surgeons have a published count for it, and only 4 have one for posterior foraminotomy (63020). CMS hides any yearly count under 11, which can leave smaller foraminotomy numbers out.
>
> Cervical Disc Replacement (TDR) is a separate badge, for information only. It lists a surgeon's published disc replacements (22856), which are not part of the decompression share. Few surgeons have one, because cervical disc replacement is mainly used in younger patients under 65.

The 355 and the 4 are fixed text, so they should be counted again after each yearly CMS update.

The Color Badge Legend and the Exact Badge Rules now have a low back part and a neck part. The low back lines are unchanged. The neck lines call the lowest and highest decompression share estimates. Each hidden year counts as 0 to 10, but CMS hides every code separately, so where it hid several, the actual share can fall outside those limits. The badge rules themselves are exactly yours. For the neck, the Partial Data line also mentions surgeons with fewer than 15 published decompressions, because 11 surgeons have every yearly count published and still fit none of the color rules.

In the Second-Opinion Rule of Thumb on the homepage, "low back" is now in three places: with the Red badge, with the Green badge, and in the sentence about the 25 metro areas, because the 1 to 13 range was counted with low back badges.

## Printing

On printed profiles, the wide neck table made the browser shrink the whole page to about 8 point text, and its last column (disc replacements) was cut off. The table now fits the page with all seven columns, and the text on printed profiles and search results is at least 13.5 point, the same size as 18 pixels on screen. A printed profile is now 5 or 6 pages, up from 3. The Pocket Card is unchanged and still prints on one page.

## Tests

TypeScript, ESLint, 142 unit tests and 279 browser tests pass on the final code. The browser tests run at phone, iPad and desktop widths, 93 at each size, and include accessibility scans of the new badges and notes, the print sizes, and the whole order of a neck list that runs over two pages.

I worked out all 5,246 neck badges a second time, separately from the site's own code, and got the same badge for every surgeon. I then compared 480 profile pages with that count, including every Green, Yellow and Red neck surgeon and everyone with a TDR badge. Their badges, TDR numbers and Next Steps all matched. So did the badges on the cards of 12 neck searches, 8 of them in Surgical Judgment Near You, where the order was right too. The results of 9 low back searches read the same, word for word, as on the site before this change. The pages I changed have no sideways scrolling between 320 and 1440 pixels wide, and no text on them is smaller than 18 pixels.
