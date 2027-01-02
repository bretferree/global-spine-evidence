# GlobalSpineEvidence.org website and data pipeline

This repository holds the GlobalSpineEvidence.org website (see "Website" below) and its CMS Medicare data ingestion pipeline, PostgreSQL and Supabase schema, search SQL functions, verification tooling, and yearly GitHub Actions refresh workflow.

## Handover guide

This part is for you, Bret, and for whoever looks after the site later. The technical reference for a developer starts at "Data sources and filtering rules" below.

### What you own and where it lives

| Service | What it does | Where to find it |
|---|---|---|
| GitHub | Holds the code (this repository, `bretferree/global-spine-evidence`) and runs the yearly Medicare update | Your GitHub account |
| Vercel | Builds the website from GitHub and serves it to visitors | Your Vercel account, free Hobby plan |
| Supabase | The database: the Medicare numbers, your videos and evidence items, the nominations received before the form was taken off, and the admin sign-in | Your Supabase organization, free plan |
| Namecheap | The two domain names, GlobalSpineEvidence.org and GlobalSpineEvidence.com | Your Namecheap account |

Nothing runs on my side. Every part of the site sits in these accounts of yours.

### The live site and the two domains

The site's address is https://globalspineevidence.org. The other three names, www.globalspineevidence.org, globalspineevidence.com and www.globalspineevidence.com, send visitors to it. These forwards are set in Vercel, in the project that has the domain, under Settings, then Domains.

The padlock comes from a free certificate that Vercel renews by itself. It keeps working as long as the DNS records at Namecheap point at Vercel. Those are the records under Domain List, Manage, Advanced DNS: an A record for `@` and a CNAME record for `www` on each domain, with the values Vercel shows on its Domains page. Leave them as they are. If one is changed or deleted, that name stops loading and Vercel's Domains page marks it with a warning.

Both domains are paid up to December 12, 2027. In Namecheap's Domain List, check that Auto-Renew is switched on for both. A domain that lapses takes the site offline, and after a grace period someone else can buy the name.

Search engines can index https://globalspineevidence.org because `.env.production` sets `NEXT_PUBLIC_SITE_STAGE` to `production` (see "Environment variables" below). The Vercel addresses that end in `.vercel.app` and the admin pages send `X-Robots-Tag: noindex, nofollow`. The other three names redirect visitors to https://globalspineevidence.org. These settings tell search engines which address to use. If you ever want to pause search indexing across every address, set `NEXT_PUBLIC_SITE_STAGE` to `staging` in Vercel and redeploy.

### Things you'll do from time to time

All of these are on the admin page, https://globalspineevidence.org/admin, after you sign in with your admin email and password.

- To add a video, go to Videos, paste the YouTube link and press Look up. The title and the picture fill in by themselves. Add a short summary, the episode number and its place in the order, tick Published and press Add video. It shows under Additional Videos on the Videos page straight away, and you can edit it later from the same list. The seven parts of the Spinal Fusion Myths series at the top of the page are kept separately, in `content/videos.ts`. Parts 1 to 5 have their YouTube links there (Part 3's was added on December 20, 2026, Part 4's on December 26, 2026, and Part 5's on January 2, 2027). When Parts 6 and 7 come out, each part's release notice there is replaced with its YouTube link and video ID, written the way Parts 4 and 5 are in the same file. You can do that on GitHub as "Changing the wording" below describes, or send the links to whoever looks after the site.
- To add a study or guideline, go to Evidence Library, choose the type and fill in the title, a short summary, the source, its link and the date. Tick Published and press Add item.
- The nomination form was taken off the site in December 2026, and old links to it now open the homepage. The nominations received before then are still listed in the Nominations table. If `RESEND_API_KEY`, `NOMINATION_INBOX` or `NOMINATION_FROM` were added in Vercel, the site no longer reads them and they can be deleted.
- Every June 15, GitHub collects the newest CMS files and stages them for the yearly Medicare update. It never publishes them by itself. The next time you open the admin page, the Yearly Medicare Data section shows the new counts next to the live ones, and if they look right you press Publish and confirm. You can also start an update yourself with "Start yearly update". Without the `GITHUB_ACTIONS_TOKEN` setting, you'll see two short steps for starting the update from GitHub in place of the button. GitHub turns off scheduled runs in a public repository after 60 days with no activity, so look at the Actions tab in early June and switch the workflow back on if it says it is disabled.

If you forget the admin password, a developer can set a new one for your user in Supabase. The site has no reset link of its own.

### Changing the wording

The main texts are in the `content` folder: the mission paragraph, the homepage guide box, the "How We Calculate Surgical Judgment & Medicare Counts" section with its color badge legend and exact badge rules for the low back and the neck, the 7-part video series, the Pocket Card, the Evidence Library sections, the About page, the practice pattern badges on the surgeon pages, the disclaimer and the search labels. `content/README.md` lists what each file contains and identifies the wording Dr. Ferree supplied.

To change one, open the file on GitHub, click the pencil icon, edit the text between the quotation marks, and click Commit changes. Vercel builds the new version and puts it live in a minute or two. If you'd rather not edit code files, send the new wording to whoever looks after the site and they can make the change.

### Settings in Vercel

The site's settings are in Vercel, in the project that has the domain, under Settings, then Environment Variables. The full list is under "Environment variables" further down. A changed setting only takes effect in a new build, so afterwards go to Deployments, open the menu next to the newest one and choose Redeploy. The one you're most likely to touch:

- `GITHUB_ACTIONS_TOKEN` turns on the "Start yearly update" button. A GitHub token stops working on the expiry date you chose when you made it, so put a reminder in your calendar to make a new one before then.

### What it costs

Vercel, Supabase and GitHub's yearly update all run on free plans. The only regular bill is the two domain renewals at Namecheap. Vercel's free plan is meant for non-commercial sites, so if the site ever takes payments or carries advertising, Vercel will ask for its paid plan.

Supabase pauses a free project that has had no activity for a week. A live site with visitors stays active. If Supabase ever emails you that the project is paused, open it in the Supabase dashboard and restore it.

The Medicare numbers can always be loaded again from CMS. Your videos, evidence items and nominations can't, so every few months it's worth keeping a copy. In Supabase, open Table Editor, choose `site_videos`, `evidence_items` and `nominations` in turn, and export each one as CSV.

### If something goes wrong

If the site shows an error after a change, open Deployments in Vercel. The newest deployment usually shows what failed. If a change went live and caused a problem, Instant Rollback puts the version before it back in one step. On the free plan it can only go back to the deployment just before the current one. After a rollback, new changes on GitHub no longer go live by themselves. Once the fix is ready, open the project's overview in Vercel, press Manage on the production deployment, choose the corrected deployment and confirm. That puts it live and switches automatic publishing back on.

If the padlock shows a warning or one of the names stops loading, Vercel's Settings, then Domains page says which record at Namecheap is missing or wrong.

If searches return an error, check whether Supabase has paused the project.

If the yearly update fails, open the run in GitHub's Actions tab. A connection error there usually means the database password changed, and "GitHub Actions yearly refresh setup" below shows how to save the new connection string.

### Bringing in another developer

GitHub (Settings, Collaborators) and Supabase (your organization's Team page) both let you invite someone and remove them again when the work is done. Vercel's free plan has a single member, so changes there stay with you unless you move to its paid plan. You can remove my access to GitHub and Supabase whenever you're ready.

## Data sources and filtering rules

The pipeline pulls three public datasets directly from their official hosts with no API keys required:

1. **CMS Medicare Physician & Other Practitioners - by Provider and Service** (`data.cms.gov/data.json`, annual CSV releases from 2019 through the latest published year).
2. **CMS Doctors and Clinicians National Downloadable File** (`data.cms.gov` Provider Data Catalog dataset `mj5m-pzi6`), matched by NPI for practice addresses, telephone numbers, facility names, and primary/secondary specialties.
3. **U.S. ZIP5 geolocation lookup** combining the U.S. Census Bureau ZCTA Gazetteer (primary coordinates) with GeoNames US postal codes for PO Box and institutional ZIP codes not covered by ZCTAs.

Each annual Medicare CSV (roughly 9.5 to 10.1 million rows per year) is streamed and filtered in chunks of 250,000 rows with pandas so the job stays within standard GitHub Actions runner memory limits. Only rows matching every filter below are kept:

- `Rndrng_Prvdr_Ent_Cd == 'I'` (individual Type-1 NPIs only; Type-2 group and hospital NPIs are excluded)
- `Rndrng_Prvdr_Type` in `['Orthopedic Surgery', 'Neurosurgery']`
- `Place_Of_Srvc == 'F'` (facility surgical claims only)
- `HCPCS_Cd` in the 16 primary index spine CPT codes below

### Primary index CPT definitions

Multilevel add-on codes (`63048`, `63035`, `22634`, `22632`, `22614`, `22840`, `22842`, `22853`) are left out by both the Python filter and a database `CHECK` constraint on `public.surgeon_cpt_yearly`, so those additional-level codes never enter the totals. The resulting figures count reported Medicare services. The public files don't identify individual operations or patients across codes and years.

| Group | Primary index CPT codes |
|---|---|
| Lumbar decompression-only (`lumbar_decomp`) | `63047`, `63030`, `63005`, `63017` |
| Lumbar fusion (`lumbar_fusion`) | `22633`, `22630`, `22612`, `22558` |
| Cervical decompression-only (`cervical_decomp`) | `63020`, `63045`, `63001`, `63015` |
| Cervical disc replacement (`cervical_cdr`) | `22856` (tracked separately for Tab 3 and shown alongside cervical metrics) |
| Cervical fusion (`cervical_fusion`) | `22551` (ACDF), `22554`, `22600` (posterior cervical fusion) |

For Tab 3 ("Surgeons With High Procedure Counts"), ACDF Neck Fusion (`22551`) is also tracked on its own (`cervical_acdf`) separately from the combined three-code `cervical_fusion` group.

### CMS `<11` privacy suppression handling

CMS omits any provider-procedure cell with fewer than 11 Medicare beneficiaries (`Tot_Benes < 11`), which makes 0 patients indistinguishable from 1 to 10 patients in a given year. To keep the data honest:

- Missing or suppressed CPT groups are stored as `NULL` (never `0`) alongside boolean suppression flags (`*_suppressed = TRUE`).
- Single-year decompression-to-fusion ratios and percentages are stored as `NULL` whenever either the numerator or denominator is `NULL`, so the database never divides by a hidden count. The surgeon profile pages work out their multi-year bounds, ratio wording and practice pattern badges from `public.surgeon_yearly_metrics` using the rules in `lib/bounds.ts`, counting each hidden year as 0 to 10, and the two ZIP-based search tabs work out their cards' badges the same way (`regionBadge`).
- The pooled ratio in `surgeon_multiyear_metrics` divides all reported decompressions by all reported fusions for each surgeon and is kept in the database for Tab 2's low back qualification filter (keeping the full list of qualifying surgeons, sorted with Motion-Preserving Focus first). The profile pages show the 0-to-10 hidden-year bounds and ratio wording instead of a single pooled ratio; the search cards show the badge name and one published count (Phase 5).
- To show how far each pooled ratio can be trusted, every surgeon's multi-year row keeps the number of years each count was published (`*_decomp_years_reported`, `*_fusion_years_reported`) and the number of years in which both were published (`*_years_both_reported`). `*_has_suppressed_years` is true when at least one year of the surgeon's span (the first to the last year with any reported spine procedure) lacks either count, including years with no published row at all. The Tab 2 and Tab 3 searches return these coverage columns with every result.

## Repository layout

- `sql/001_schema.sql`: Tables, constraints, trigram and bounding-box indexes, Row Level Security policies, and `etl_staging` mirror tables.
- `sql/002_views_and_functions.sql`: Public read-only view `v_surgeon_directory`, `haversine_miles()`, RPC functions for all three search tabs, `compute_staging_comparison()`, and atomic `publish_etl_run()`.
- `sql/003_verification_queries.sql`: Standalone SQL integrity and sample queries for all three search tabs.
- `etl/config.py`: CPT code lists, excluded add-on codes, filter constants, and catalog endpoints.
- `etl/discover.py`: Automatic discovery of available CMS release years from `data.cms.gov/data.json`, latest DAC NDF URL, and Census/GeoNames ZIP tables.
- `etl/transform.py`: Chunked pandas filtering, `<11` suppression handling, yearly and multi-year aggregation, DAC NPI address matching, and load-time ZIP5 geocoding (the address, ZIP and coordinates of a surgeon always come from the same record).
- `etl/load.py`: PostgreSQL `COPY` bulk loader into `etl_staging.*` (bound to one run at a time), pre-publish comparison summary, and atomic swap into `public.*`.
- `etl/run_pipeline.py`: Main CLI entrypoint.
- `etl/spot_check.py`: Independent verifier that compares loaded database numbers against live raw rows from the CMS Data API.
- `tests/test_etl_logic.py`: Unit tests covering CPT rules, add-on exclusion, `<11` suppression, pooled ratios and their coverage counts, address and coordinate consistency, credentials that disagree between the two files, cache reuse, stream restarts, repeated source rows, `COPY` serialization, and the verifier's Tab 2 check on exact counts.
- `.github/workflows/cms-annual-refresh.yml`: Scheduled yearly workflow and on-demand manual/admin trigger.

## Database schema and search RPC functions

The schema installs cleanly on Supabase PostgreSQL (where extensions live in `extensions` and `anon`/`authenticated`/`service_role` roles exist) and on standalone PostgreSQL.

Core public tables:

- `public.zip_centroids`: 5-digit ZIP centroids (`zip5`, `latitude`, `longitude`, `city`, `state_code`, `source`).
- `public.surgeons`: One row per individual Type-1 clinician who met the Medicare filtering rules (`entity_type_code = 'I'`), with normalized name, `search_name` trigram index, specialty, DAC practice address and phone, and load-time `(latitude, longitude)`. The credentials each file gives are kept in `medicare_credentials` and `clinician_file_credentials`. When the two name different degrees (for example MD and DO), `credentials_conflict` is true and the displayed `credentials` is left empty until the entry is reviewed.
- `public.surgeon_cpt_yearly`: Per-surgeon, per-year, per-CPT raw counts (`tot_benes`, `tot_srvcs`, `tot_bene_day_srvcs`), constrained to the 16 primary index codes and `tot_benes >= 11`.
- `public.surgeon_yearly_metrics`: Yearly Lumbar and Cervical totals, suppression flags, ratios, `% Decompression-Only`, ACDF (`22551`), and Cervical CDR (`22856`).
- `public.surgeon_multiyear_metrics`: Pooled multi-year summary per surgeon with partial indexes tuned for Tab 2 thresholds and Tab 3 procedure volume rankings.
- `public.etl_runs`: Audit trail of every refresh run, including source URLs and versions, filter counts, and before/after comparison summaries. It is readable only server-side (the database owner and Supabase's `service_role`); neither the public key nor an ordinary signed-in account can read it.

Search RPC functions exposed to `anon` and `authenticated` (read-only):

- **Tab 1 autocomplete**: `SELECT * FROM public.search_surgeons_autocomplete('Smith', 15);` (a leading "Dr." and trailing credentials or suffixes such as "MD" or "Jr." are ignored, so "Dr. Bret Ferree" and "Bret Ferree, MD" both work)
- **Tab 1 full profile**: `SELECT public.get_surgeon_profile('1003018748');` (returns surgeon metadata, multi-year Lumbar and Cervical summary, year-by-year table, and per-CPT breakdown in one JSONB payload). The year-by-year table lists only years with at least one published row. A year between `years_min` and `years_max` with no entry had no published counts, so the website shows it as not published, never as zero.
- **Tab 2 motion-preserving search**: `SELECT * FROM public.search_tab2_surgeons('45202', 50, 'lumbar', FALSE, 100, 0);` The fourth argument includes surgeons with at least 15 published decompressions and no published fusion count when set to `FALSE`. Set it to `TRUE` to keep only qualifying surgeons with published fusion counts; the website always passes `FALSE` since the "Show only surgeons with published fusion counts" checkbox came off the search on December 20, 2026 (an old address with `numeric=1` shows the whole list). The website collects the matching rows, calculates the profile badges and bounds from yearly counts, then sorts by badge and minimum ratio before displaying each page. The function returns a surgeon with a published fusion count only when the published ratio is above 3.0 : 1, and since Milestone 10 a surgeon can be green below that, so the website also runs the Tab 3 search for `'lumbar_decomp'` with the same ZIP code and distance and adds every surgeon with a green badge the function left out (`possibleGreenRows` in `lib/search-build.ts`; 7 surgeons nationwide on December 29, 2026).
- **Tab 3, Surgeons With High Procedure Counts**: `SELECT * FROM public.search_highest_volume_by_procedure('45202', 50, 'lumbar_decomp', 100, 0);` (accepts `'lumbar_decomp'`, `'cervical_decomp'`, `'cervical_cdr'`, `'acdf'`, or `'lumbar_fusion'`, sorted by `procedure_volume DESC, distance_miles ASC`, returning the surgeon's overall Lumbar or Cervical ratio side by side with that ratio's coverage columns)
- **Single-code choices on Tab 3 (Phase 3)**: Lumbar Microdiscectomy / Laminotomy (63030) and Lumbar Laminectomy for Stenosis (63047) need no database change. The website runs the `'lumbar_decomp'` search above for the ZIP code and distance, reads each of those surgeons' published rows for the one code from `public.surgeon_cpt_yearly` (publicly readable), adds them up over the years (the same total as the code's line in the surgeon page's Top Procedures), and sorts by that count, highest first, then distance (`lib/search-build.ts`). The rows for the one code are read in batches of 50 surgeons, at most four batches at a time. On a phone, where the closed dropdown cuts long procedure names short, the whole name of the chosen procedure is also shown under it once scripts run (`components/search/ProcedureField.tsx`).
- **Neck on Surgical Judgment Near You (Phase 3, new order in Milestone 9)**: that search, set to Cervical, does not use `search_tab2_surgeons`. The website runs the Tab 3 search for `'cervical_decomp'` (63020, 63045, 63001, 63015) and for `'cervical_cdr'` (22856) with the same ZIP code and distance and lists every surgeon either search returns once (`combineNeckRows` in `lib/search-build.ts`). It then works out each one's neck badge, leaves out red, and sorts green, yellow, Partial Data; within each group by the lowest possible decompression share, highest first, then distance, then published decompressions. Partial Data surgeons with a published 22856 count and no published decompressions come last, by that count, highest first, then distance (`compareNeckEntries` in `lib/bounds.ts`).
- **Cervical Decompression Badge (Milestone 9)**: `neckBadge` in `lib/bounds.ts`, from `public.surgeon_yearly_metrics`. D is `cervical_decomp`, F is `cervical_fusion`, each hidden year counts as 0 to 10, and the first rule that fits sets the badge:
  1. Gray, Low Medicare Volume: no published decompression, fusion or disc replacement count in any year.
  2. Green, Cervical Decompression Focus: `D_min / (D_min + F_max)` of at least 40% and `D_min` of at least 30.
  3. Yellow, Balanced / Selective Cervical Practice: that share at least 25% and under 40% with `D_min` of at least 15, or at least 40% with `D_min` from 15 to 29.
  4. Red, Fusion-Predominant Cervical Practice: `F_min` above 0 and `D_max / (D_max + F_min)` under 25%.
  5. Gray, Partial Data: everyone else.
- **Cervical Disc Replacement (TDR) badge (Milestone 9)**: a separate badge with the published 22856 total (`cervical_cdr` added up over the years), for information only, shown when that total is above 0. It is never part of the share.
- **Where the badges are (Milestone 9)**: every surgeon page has the low back and the neck badge side by side, each with its own Next Step when it is red (`RED_NEXT_STEP_TEXT` and `NECK_NEXT_STEP_TEXT` in `content/profile.ts`), and the disc replacement badge under the neck one. Low back cards show the low back badge. Neck cards, on Surgical Judgment Near You and on the three neck procedures of Surgeons With High Procedure Counts, show the neck badge and the disc replacement badge, with a short note above the results and a line on each profile link saying the low back badge is on the full profile. No database change.
- **Search cards (Phase 5)**: every card has the same few lines (`SurgeonCard` in `components/search/SurgeonCards.tsx`): name, specialty, city, state and distance; the badge of the card's region by name only, after "Surgical Judgment:" on low back cards and "Cervical Decompression Badge:" on neck cards; the Procedure Experience Count; and the link "View Full Medicare Data & Ratio Breakdown". The count is the published low back decompression count (`decomp_volume`) on Surgical Judgment Near You, the published neck decompression count alone on its neck list (63020, 63045, 63001 and 63015, since December 24, 2026; disc replacements are in their own badge, and a surgeon listed for those alone reads "Not published by CMS"), and the chosen procedure's count (`procedure_volume`) on Surgeons With High Procedure Counts. The full breakdown, "<11" ranges, ratios, street address and phone number are on the profile page only; a card shows a fusion count only when the chosen procedure is a fusion. No database change.
- **Neck note numbers (Milestone 9)**: "355 surgeons" and "only 4" in About the neck numbers (`CERVICAL_NOTE` in `content/profile.ts`) are fixed text, counted on December 24, 2026 as the surgeons with a published row for 63045 and for 63020 in `public.surgeon_cpt_yearly`. Count them again after each yearly CMS update.
- **Low back badge, second green rule (Milestone 10)**: `practiceBadge` in `lib/bounds.ts` is green when the lowest possible ratio `D_min / F_max` is at least 3.0, and since December 29, 2026 also when `D_min` is at least 30, that ratio is at least 2.0 and at most one year has a published `lumbar_fusion` count (before: `D_min` of at least 60 and no year with a published fusion count). D is `lumbar_decomp` and each hidden year counts as 0 to 10. No database change: every page and search works the badge out from the yearly rows, and Surgical Judgment Near You adds the green surgeons its database search leaves out (see Tab 2 above). The nationwide totals are in `docs/milestone-10-checks.md`.
- **The homepage's metro line (Phase 5, new range in Milestone 10)**: "1 to 16 Green-badge low back surgeons within 50 miles of the city center" is fixed text in `content/site.ts` (`GUIDE_SECOND_OPINION_TEXT`), checked on December 29, 2026 against the 2019 to 2024 data (`docs/milestone-10-checks.md`; how the 25 metro areas and their ZIP codes were chosen is in `docs/phase-5-checks.md`). Check it again after each yearly CMS update and after any change to the green rule.

## Running the pipeline locally

Install Python 3.11+ and the dependencies:

```bash
pip install -r requirements.txt
```

Run unit tests:

```bash
python -m unittest discover -s tests -v
```

Apply the schema and load all CMS releases from 2019 onward into Supabase or PostgreSQL (direct publish for initial setup). For Supabase, use the Session pooler connection string (the **Connect** button at the top of the Supabase dashboard, then **Session pooler**), which works over IPv4 on port 5432:

```bash
export DATABASE_URL="postgresql://postgres.<project-ref>:<password>@aws-1-us-west-2.pooler.supabase.com:5432/postgres?sslmode=require"
python -m etl.run_pipeline --apply-schema --min-year 2019 --cache-dir data_cache --summary-out etl_summary.json
```

Downloaded files are kept in the cache folder together with a note of the source version they came from (the CMS catalog's `modified` date, or the server's Last-Modified and ETag). A later run reuses a cached file only when the source still reports the same version, and downloads it again otherwise. The run summary and `public.etl_runs.source_metadata` record which version was used.

Run the independent CMS Data API spot-check verifier after loading. It checks exactly the calendar years of the published run, checks Tab 2 results against their threshold on the exact counts, and fails if the name search or a Tab 3 test search near ZIP 45202 comes back empty:

```bash
python -m etl.spot_check --out spot_check_report.json
```

### Staged refresh and pre-publish review

For routine yearly refreshes, run with `--stage-only`. The pipeline loads everything into `etl_staging.*`, compares the staged counts against the currently live `public.*` tables, and writes the comparison JSON into `public.etl_runs` without changing anything visitors see on the site:

```bash
python -m etl.run_pipeline --min-year 2019 --stage-only --summary-out staged_summary.json
```

Once the pre-publish counts look right, publish atomically in a single transaction:

```bash
python -m etl.run_pipeline --publish-run <run_id>
```

The staging tables hold one run at a time. Staging a new run marks any earlier run that was still waiting as superseded, and publishing refuses a run that no longer owns the staging tables, so the figures that go live are always the ones that were reviewed. Publishing also refuses a run that is missing rows for any of its years, or that would remove a calendar year that is live now. To change the year range on purpose, add `--allow-year-range-change` to the publish command. A run whose requested years are not all in the CMS catalog, or whose yearly file yields no spine rows, stops before anything is loaded.

## GitHub Actions yearly refresh setup

The workflow at `.github/workflows/cms-annual-refresh.yml` is scheduled to stage a refresh on June 15 at 06:00 UTC. GitHub disables scheduled runs after 60 days of inactivity in a public repository, so check the Actions tab before June 15 and enable the workflow again if needed. You can also start it manually there. The admin page's Yearly Medicare Data section starts the same workflow (see Website below) and publishes a staged run after you review it. The workflow gives each run up to two hours, since a first run downloads every yearly CMS file.

Your repository already has the `SUPABASE_DATABASE_URL` secret the workflow needs. Once the code is in GitHub, test the refresh with step 3 below. Steps 1 and 2 are only for fixing a connection error, or after you reset the database password:

1. Open the repository on GitHub and go to **Settings > Secrets and variables > Actions**.
2. Update the existing `SUPABASE_DATABASE_URL` secret with a fresh copy of the Supabase **Session pooler** connection string (Supabase dashboard, **Connect** button, **Session pooler**; it starts with `postgresql://postgres.<project-ref>:` and uses port 5432), with the password placeholder replaced by your database password and `?sslmode=require` added at the end. A password made only of letters and numbers needs no changes. If it contains special characters such as `%`, `@`, `/` or `#`, use their URL-encoded forms (`%25`, `%40`, `%2F` or `%23`), and make sure nothing follows `require`, not even a line break. Keep the connection string private. GitHub's hosted runners have no IPv6, and Supabase's direct connection (`db.<project-ref>.supabase.co`) is IPv6-only unless the paid IPv4 add-on is enabled, so the direct string would fail there. Leave the Transaction pooler (port 6543) aside as well, since the pipeline holds one session open for its bulk loads.
3. To test the refresh, open **Actions > CMS Annual Medicare Data Refresh > Run workflow**, choose `stage_only` and leave the starting year at 2019. When the run finishes, download the summary under Artifacts and compare the new figures with the live ones. Keep the run ID for the Publish step. `publish_direct` replaces the live data immediately and should only be used for a deliberate direct load.
4. In `stage_only` mode the workflow leaves live data untouched and stores the comparison summary in `public.etl_runs`. To publish the reviewed run, run the workflow again with `mode=publish_existing_run` and that run ID (or call `public.publish_etl_run(run_id)` from the admin backend). Tick `allow_year_range_change` only when a published year is meant to be dropped.

## Website

The public website and the admin page are a Next.js app (App Router, TypeScript, Tailwind CSS) in this repository, next to `etl/` and `sql/`. Vercel detects it with no settings. The browser never talks to the database: pages are server components, searches are plain GET forms plus one route handler (`/api/autocomplete`), and every admin action is a server action. Data calls go through one module, `lib/db` (`rpc(name, args, opts)`, and the read-only `fetchYearlyMetrics(npis)` and `fetchCptCodeRows(npis, code)`).

### Pages

| Address | What it is |
|---|---|
| `/` | Mission paragraph and Dr. Ferree's second paragraph (`HOME_BRIDGE`), then his guide box (`GUIDE_*` in `content/site.ts`) directly above the three search tabs: Surgical Judgment Near You (`?tab=zip`, open by default), Surgeons With High Procedure Counts (`?tab=procedure`) and Look Up a Surgeon by Name (`?tab=name`). All three work with JavaScript off. Under each tab, "How We Calculate Surgical Judgment & Medicare Counts" opens and closes (a `<details>` element, closed at first). The cards on both ZIP-based tabs show the surgeon page's badge for the region searched, by name, and one published count. Surgical Judgment Near You sorts both regions green, yellow, then Partial Data; red neck surgeons are not in its neck list. |
| `/surgeon/[npi]` | Profile: the low back badge and the Cervical Decompression Badge at the top, each with its Next Step when red, and the disc replacement badge where CMS published a count (the Cervical section starts with About the neck numbers), then for each region a plain-English summary, side-by-side bars with the 2019 to 2024 bounds and the ratio (`lib/bounds.ts`), the Top Procedures list (up to five CPT codes with their published counts), the Multi-Year Combined Summary counts and the Year-by-Year table |
| `/videos` | "Spinal Fusion Myths" video library |
| `/pocket-card` | Shared Decision-Making Pocket Card: five steps and the Green-Flag vs. Caution checklist, in large text on screen, printing on one US Letter page (Step 1's question for a low ratio as Dr. Ferree updated it on December 20, 2026) |
| `/evidence` | Global Evidence Library, filter by type |
| `/nominate` | Old address of the nomination form, now a permanent redirect to the homepage (`next.config.ts`) |
| `/about`, `/disclaimer` | About Global Spine Evidence and Medical Disclaimer (both using Dr. Ferree's wording), see `content/README.md` |
| `/admin/login`, `/admin` | Admin: Videos, Evidence Library, Yearly Medicare Data, and the Nominations received before the form was taken off (not indexed) |

The main public information, the Pocket Card, the profile badges and the search labels are in `content/`. Some form labels, instructions and messages are in the page and component files. `content/README.md` describes each file and the source of its wording.

### Setting up the database for the website

Run `sql/004_site.sql` after `001` and `002` (it is safe to run again). It adds the Tab 2 two-group search, the content tables, the admin functions, `get_data_coverage()`, and two helpers for the search pages: `zip_is_known()` (so a ZIP code that is not in the ZIP table gets its own message instead of "no surgeons found") and `get_region_years()` (the earlier helper for looking up published years). The search pages read `surgeon_yearly_metrics` directly to work out each surgeon's low back badge; the yearly counts and the ratio breakdown are on the profile page. Then add the site owner as an administrator, after his Supabase Auth user exists (Supabase dashboard, Authentication, Users shows the user id):

```sql
INSERT INTO public.site_admins (user_id, note) VALUES ('<user id>', 'Bret Ferree');
```

### Environment variables (Vercel)

| Variable | Needed | Meaning |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase project URL and the public (anon) key |
| `NEXT_PUBLIC_SITE_STAGE` | no | Anything except `production` sends `X-Robots-Tag: noindex` on every address. With `production` (set in `.env.production`), only the site's own address (`SITE_HOST`) may be indexed, and `/admin` stays excluded by its own `X-Robots-Tag: noindex` and robots meta tag: every other address, such as the `.vercel.app` ones and previews, still sends `X-Robots-Tag: noindex`. At either stage `robots.txt` blocks only `/api/`, because search engines obey a noindex only on pages they are allowed to fetch. A value set in Vercel takes precedence. |
| `SITE_HOST` | no | The site's own address for the rule above, default `globalspineevidence.org` |
| `GITHUB_ACTIONS_TOKEN`, `GITHUB_REPOSITORY` | no | A fine-grained token with Actions write on the repository turns on the admin "Start yearly update" button (default repository `bretferree/global-spine-evidence`). Without the token, or when GitHub does not confirm the start, the admin page shows a link to the Actions page and two plain steps. |

### Admin sign-in

`/admin` needs a real Supabase Auth session: sign in at `/admin/login` with email and password. The account must also be listed in `public.site_admins` (`is_site_admin()` true); otherwise the page says "Not authorised" and offers Sign out. A yearly Medicare update goes live only after an administrator confirms Publish. Videos and evidence items appear when you save them with Published selected.

Local testing only: when **both** `DATA_BACKEND=localpg` and `LOCAL_ADMIN_TEST_USER_ID=<uuid>` are set, `/admin` treats every visitor as that user (no password), and the data layer talks to a local PostgreSQL through `pg`. This cannot switch on by accident on Vercel: Vercel never sets `DATA_BACKEND`, the local path needs both variables, and the code refuses it on any Vercel deployment, production or preview (Vercel sets `VERCEL=1` on all of them). In local test mode, `/admin/login?preview=form` still shows the sign-in form, so the accessibility tests can check it.

### Running it locally

```bash
npm install
npm run dev            # needs a database: set the variables below, or the Supabase ones
npm run build && npm start
```

Local PostgreSQL setup (see the header of `e2e/fixtures/supabase_stub.sql` for the order): the stub, `001`, `002`, `004`, then the stub again (adds the test administrator `00000000-0000-4000-8000-00000000a001`). Then load the Medicare data into the same database with the pipeline (see "Running the pipeline locally" above), for example `DATABASE_URL=postgresql://postgres@127.0.0.1:55432/postgres python -m etl.run_pipeline --min-year 2019 --cache-dir data_cache`. The browser tests need the 2019 to 2024 data: several of them use particular surgeons and ZIP codes, such as NPI 1548601461 and ZIP 45202. Then:

```bash
export DATA_BACKEND=localpg
export LOCAL_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/postgres
export LOCAL_ADMIN_TEST_USER_ID=00000000-0000-4000-8000-00000000a001
```

### Tests

```bash
npm run lint && npx tsc --noEmit   # lint and types
npm test                           # unit tests (vitest): formatting, ZIP, YouTube links, ratio bounds and badges, SQL building, Phase 3 list building
npm run test:e2e                   # builds, starts the site on port 3100, runs Playwright
```

The Playwright tests run in Chromium at three sizes (phone 390x844, iPad 820x1180, desktop 1280x900) against `next start` with the local PostgreSQL backend. They run axe-core with the tags wcag2a, wcag2aa, wcag2aaa, wcag21a, wcag21aa, wcag22aa and best-practice on the public pages, the search states listed in `e2e/a11y.spec.ts`, the sign-in form and the signed-in admin screens; they also cover keyboard-only paths, printing the Pocket Card to one Letter page, the print sizes of surgeon pages and search results (13.5pt or larger, the yearly tables no wider than the paper), the `/nominate` redirect and the admin forms. A small local server stands in for YouTube's oEmbed answer and browser requests to any other host are refused, so tests never reach the network. Rows the tests add (their titles and names start with "E2E") are removed when the run ends. A made-up staged run for the admin comparison table is read from `e2e/fixtures/refresh-status-staged.json` when the page address has `?status_fixture=staged`, and only in the local test setup.

Screen reader checks with NVDA are done by hand on Windows, since they cannot run in a script.
