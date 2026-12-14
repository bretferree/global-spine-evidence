# Milestone 2: website checks

Prepared by: Thomas Darby
Date: December 14, 2026

This note covers the website in the global-spine-evidence repository (the Next.js app beside `etl/` and `sql/`) and the database additions in `sql/004_site.sql`, which are already in your Supabase project.

## Accessibility

I scanned every page with axe-core, using its level A and AA rules for WCAG 2.0, 2.1 and 2.2, its AAA rules and its best-practice rules. The scan covered 29 page states: each search tab empty, with results, with no results and with a ZIP code that doesn't exist, the surgeon page, every content page, the nomination form showing its error messages, and the admin screens. I ran it at three screen sizes, a phone (390 pixels wide), an iPad (820) and a desktop (1280). axe found no violations at any size. The AAA rules include the enhanced contrast check, which asks for 7:1 on normal-size text.

For the senior-friendly layout in the specification, I also measured the pages as they load from your Supabase project, at the same three sizes. The smallest text anywhere is 18px, and body text is 20px. Every text box, menu and button is at least 56px tall. No page scrolls sideways at any of the three sizes.

## Keyboard and printing

Everything works with the keyboard alone. The first Tab stop is a "Skip to main content" link. In Tab 1, typing part of a name opens the list of matches, the arrow keys move through it, Enter opens the surgeon's page and Escape closes the list. The three tabs move with the arrow keys, Home and End. In Tab 2, the decompression-focused surgeons come first and the "numeric ratio only" checkbox removes them. When no surgeon is found within 10 miles, a button offers to search again with a wider radius. Tab 3 lists surgeons by procedure count, highest first. All three searches and the nomination form also work with JavaScript turned off.

The pocket card prints on exactly one US Letter page. Print Results keeps the search and its results on paper.

## Forms and the admin page

A nomination is saved first, before any email is tried. Missing or invalid fields show an error message linked to the field. Very fast submissions and a hidden trap field keep out simple bots. Nominations are listed on the admin page. Emailing them to your office inbox needs a Resend key and the inbox address in Vercel; that part is covered by unit tests only for now.

On the admin page I added, edited and deleted a video and an evidence item, and checked that a video marked as not published disappears from the public video page. The yearly data screen shows the recent refresh runs and, when a run is staged, its counts beside the live ones, with a confirm step before Publish. No new run is staged in your project yet, so I checked that view with a sample staged run on a test copy of the database. The "Start yearly update" button needs a GitHub token in Vercel; without one, the page links to the Actions tab and gives two plain steps. That button is also covered by unit tests only.

## In your Supabase project

I checked the database functions in your project role by role, and undid every test change afterwards. A visitor can search, read published videos and evidence items, and send a nomination. A visitor cannot call any admin function or read the nominations, the admin list or the refresh records. A signed-in account that isn't on the admin list gets "Not authorised". Publishing a run that isn't the staged one is refused. I also built the site with only its public settings, the project address and the publishable key, and loaded every page from your project's data.

In all, 177 browser tests (59 at each screen size) and 63 unit tests pass.

## Still to check on the staging site

- A screen reader pass with NVDA on Windows, once the staging address is online.
- Signing in to the admin page with your own account, once you've sent the email you'd like to use.
- The nomination email and the "Start yearly update" button, once their settings are in Vercel.

The texts still waiting for your wording are listed in `content/README.md`.
