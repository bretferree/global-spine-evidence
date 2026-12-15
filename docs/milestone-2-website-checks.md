# Milestone 2: website checks

Prepared by: Thomas Darby
Date: December 15, 2026

This note covers the website in the global-spine-evidence repository (the Next.js app beside `etl/` and `sql/`) and the database additions in `sql/004_site.sql`, which are already in your Supabase project. Vercel builds the staging site from the repository's main branch, at https://global-spine-evidence.vercel.app.

## Accessibility

I ran axe-core, using its level A and AA rules for WCAG 2.0, 2.1 and 2.2, its AAA rules and its best-practice rules, 37 times at each of three screen sizes, a phone (390 pixels wide), an iPad (820) and a desktop (1280), and on the phone twice more with its menu open. The scans covered each search tab empty and with results, a name with no match in Tab 1, and on Tabs 2 and 3 a search with no surgeon nearby (with its wider-search button), a ZIP code that isn't in the ZIP code list, and a ZIP code box left blank or not 5 digits. They also covered the surgeon page, the page-not-found screen, every content page, the video and evidence pages both empty and with a sample video and a sample evidence item, the nomination form showing its error messages, the admin sign-in form, and the signed-in admin screens, including editing, a delete confirmation, a sample staged run and the publish confirmation. A few screens were scanned twice by different tests. axe found no violations at any size. The AAA rules include the enhanced contrast check, which asks for 7:1 on normal-size text.

For the senior-friendly layout in the specification, I also measured 12 pages and search views as they load from your Supabase project, at the same three sizes. On those pages the smallest text was 18px and body text was 20px, the shortest text box, menu or button was 58px tall (the Menu button on a phone), and none of them scrolled sideways. The style sheet sets text boxes, menus and buttons to at least 56px.

## Keyboard and printing

I checked these with the keyboard alone: the "Skip to main content" link, which is the first Tab stop; the Menu button that holds the page links on a phone, which opens with Enter and closes with Escape or when a link is chosen; the three search tabs, which move with the arrow keys, Home and End; the name suggestions in Tab 1, where typing part of a name opens the list of matches, the arrow keys move through it and keep the chosen name in view, Enter opens the surgeon's page and Escape closes the list; the ZIP and procedure searches; the "numeric ratio only" checkbox in Tab 2, which removes the decompression-focused surgeons listed first; and the wider-search button that appears when no surgeon is found within the chosen distance. All three searches and the nomination form also work with JavaScript turned off.

The pocket card prints on exactly one US Letter page, with the question about the hospital case log in a heavy frame so that it stands out. Print Results prints the search and the results on screen. When there is more than one page of results, the printout says which ones it holds, for example results 1 to 100 of 250.

## Screen reader (NVDA)

On December 15 I went through the staging site with the NVDA screen reader (version 2026.3.2) in Microsoft Edge on Windows 11, using the keyboard only, and checked what NVDA said in its speech log. The pass covered the home page and the three search tabs, the name suggestions in Tab 1, a ZIP code search with its error messages, a procedure search, a surgeon page and its year-by-year tables, the nomination form and its error messages, the pocket card, video, evidence, About and Disclaimer pages, the admin sign-in form and the footer.

NVDA read out the page titles, headings and landmarks, the search tabs with their place ("1 of 3"), how many name suggestions there are as you type, how many results a search found, every error message, and the column and row headings with each table cell.

It also turned up four problems, which this update fixes:

- After you chose a name suggestion, the surgeon's page opened, but NVDA stayed on the search box, which was no longer on the page, so its keys for moving by heading found nothing until you clicked into the page. Now the keyboard focus moves to the main heading of the new page, after a name suggestion and after any link to another page of the site.
- In the year-by-year tables, NVDA reads "<11" as "less 11" at its usual punctuation setting, and as just "11" with punctuation turned off. The tables now give screen readers "fewer than 11" instead.
- The four boxes of the nomination form are now announced as required.
- The footer's copyright line was read with the year run into the site name ("2026Global Spine Evidence"). It is now read with the space.

The browser tests check each of these fixes, and they are on the staging site. Three things I left as they are, since none of them hides anything: after a search NVDA says the number of results more than once, the facts on each result card are read as a list with two items per fact, a label and a value, and after the "Skip to main content" link NVDA reads the main part of the page through in one go.

## Numbers on the pages

Each pooled ratio has a note beside it with the years each of its two counts comes from, and it says so when the two counts share no year. A ratio is worked out from the two counts and rounded once, with more decimals where one decimal would hide that it is above 3.0 or 1.5 (604 decompressions to 201 fusions shows as 3.005 : 1). Totals are labelled as the counts CMS published. A ZIP code that isn't in the ZIP code list gets its own message instead of "no surgeons found".

## Forms and the admin page

A nomination is saved first, before any email is tried. Missing or invalid fields show an error message linked to the field. Very fast submissions and a hidden trap field keep out simple bots. Nominations are listed on the admin page, each with whether its email to the office was sent, failed or isn't set up yet. Emailing them to your office inbox needs a Resend key and the inbox address in Vercel. Sending is covered by unit tests only for now; the browser tests check the "not set up" case.

On the admin page I added, edited and deleted a video and an evidence item, and checked that a video marked as not published disappears from the public video page. The yearly data screen shows the recent refresh runs and, when a run is staged, its counts beside the live ones, with a confirm step before Publish. Your project now has one staged run, from the refresh test on December 14, and its counts are the same as the live ones. Nothing changes on the site unless it is published. I checked that view with a sample staged run on a test copy of the database, because your project has no admin account yet. If Publish fails, the page says whether the database refused it, in which case nothing changed, or whether the answer was lost, in which case it asks you to check which run is live before trying again. The "Start yearly update" button needs a GitHub token in Vercel. Without one, or when GitHub doesn't confirm the start, the page links to the Actions tab and gives two plain steps. That button is covered by unit tests only.

## In your Supabase project

I checked the database functions in your project role by role, and undid every test change afterwards. A visitor can search, read published videos and evidence items, and send a nomination. A visitor cannot call any admin function or read the nominations, the admin list or the refresh records. A signed-in account that isn't on the admin list gets "Not authorised". Publishing a run that isn't the staged one is refused. I also ran the website locally with only its public settings, the project address and the publishable key, and checked the public pages against your Supabase project. Opening the admin page there took me to the sign-in screen. I tested the signed-in admin screens separately, with a local test account and a test copy of the database.

In all, 219 browser tests (73 at each screen size) and 73 unit tests pass.

## Still to check on the staging site

- Signing in to the admin page with your own account, once you've sent the email you'd like to use.
- The nomination email and the "Start yearly update" button, once their settings are in Vercel.

The texts still waiting for your wording are listed in `content/README.md`.
