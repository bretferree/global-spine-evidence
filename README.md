# GlobalSpineEvidence.org website and data pipeline

This repository holds the GlobalSpineEvidence.org website (see "Website (Milestone 2)" below) and its CMS Medicare data ingestion pipeline, PostgreSQL and Supabase schema, search SQL functions, verification tooling, and yearly GitHub Actions refresh workflow.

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

For Tab 3 ("Highest-Volume Surgeons by Specific Procedure"), ACDF Neck Fusion (`22551`) is also tracked on its own (`cervical_acdf`) separately from the combined three-code `cervical_fusion` group.

### CMS `<11` privacy suppression handling

CMS omits any provider-procedure cell with fewer than 11 Medicare beneficiaries (`Tot_Benes < 11`), which makes 0 patients indistinguishable from 1 to 10 patients in a given year. To keep the data honest:

- Missing or suppressed CPT groups are stored as `NULL` (never `0`) alongside boolean suppression flags (`*_suppressed = TRUE`).
- Single-year decompression-to-fusion ratios and percentages are stored as `NULL` whenever either the numerator or denominator is `NULL`, so the frontend displays `N/A (suppressed count)` rather than dividing by zero or inventing a ratio.
- The pooled ratio divides all reported decompressions by all reported fusions for each surgeon. CMS may publish the two counts for different years, sometimes with no year in common. The result describes the published services and can overstate or understate the surgeon's actual ratio. If either pooled count is missing, the ratio is N/A.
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
- **Tab 2 motion-preserving search**: `SELECT * FROM public.search_motion_preserving_surgeons('45202', 50, 'lumbar', NULL, 15, 100, 0);` (defaults to ratio `> 3.0` for Lumbar and `> 1.5` for Cervical with multi-year volume `>= 15`, using a bounding-box pre-filter and Haversine distance, sorted by `multiyear_ratio DESC, distance_miles ASC`; the threshold and the sort use the exact ratio of the pooled counts, and the two-decimal `multiyear_ratio` is only the displayed value)
- **Tab 3 highest volume by procedure**: `SELECT * FROM public.search_highest_volume_by_procedure('45202', 50, 'lumbar_decomp', 100, 0);` (accepts `'lumbar_decomp'`, `'cervical_decomp'`, `'cervical_cdr'`, `'acdf'`, or `'lumbar_fusion'`, sorted by `procedure_volume DESC, distance_miles ASC`, returning the surgeon's overall Lumbar or Cervical ratio side by side with that ratio's coverage columns)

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

## Website (Milestone 2)

The public website and the admin page are a Next.js app (App Router, TypeScript, Tailwind CSS) in this repository, next to `etl/` and `sql/`. Vercel detects it with no settings. The browser never talks to the database: pages are server components, searches are plain GET forms plus one route handler (`/api/autocomplete`), and every admin action is a server action. Data calls go through one module, `lib/db` (`rpc(name, args, opts)`).

### Pages

| Address | What it is |
|---|---|
| `/` | Mission paragraph and three search tabs (`?tab=name`, `?tab=zip`, `?tab=procedure`). All three work with JavaScript off. |
| `/surgeon/[npi]` | Profile: Lumbar and Cervical Multi-Year Combined Summary, Year-by-Year tables, coverage note |
| `/videos` | "Spinal Fusion Myths" video library |
| `/pocket-card` | 5-Question Doctor Visit Pocket Card (prints on one US Letter page) |
| `/evidence` | Global Evidence Library, filter by type |
| `/nominate` | Surgeon nomination form (4 fields) |
| `/about`, `/disclaimer` | About Dr. Ferree (draft) and Medical Disclaimer (approved by Dr. Ferree), see `content/README.md` |
| `/admin/login`, `/admin` | Admin: Videos, Evidence Library, Yearly Medicare Data, Nominations (not indexed) |

The main public information, pocket-card questions and search labels are in `content/`. Some form labels, instructions and messages are in the page and component files. `content/README.md` lists which texts are drafts waiting for Dr. Ferree's wording.

### Setting up the database for the website

Run `sql/004_site.sql` after `001` and `002` (it is safe to run again). It adds the Tab 2 two-group search, the content tables, the admin functions, `get_data_coverage()`, and two helpers for the search pages: `zip_is_known()` (so a ZIP code that is not in the ZIP table gets its own message instead of "no surgeons found") and `get_region_years()` (the years CMS published each pooled count in, shown beside each ratio). Then add the site owner as an administrator, after his Supabase Auth user exists (Supabase dashboard, Authentication, Users shows the user id):

```sql
INSERT INTO public.site_admins (user_id, note) VALUES ('<user id>', 'Bret Ferree');
```

### Environment variables (Vercel)

| Variable | Needed | Meaning |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase project URL and the public (anon) key |
| `NEXT_PUBLIC_SITE_STAGE` | no | Anything except `production` sends `X-Robots-Tag: noindex` and a `robots.txt` that disallows everything. Set `production` only for the public launch. |
| `RESEND_API_KEY`, `NOMINATION_INBOX` | no | When both are set, the website saves each nomination and then tries to email it to the office through Resend. A failed email does not remove the nomination from the admin page, and the admin page's Nominations table says for each one whether its email was sent, failed or is not set up. |
| `NOMINATION_FROM` | no | Sender, default `Global Spine Evidence <onboarding@resend.dev>` |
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
npm test                           # unit tests (vitest): formatting, ZIP, YouTube links, nominations, SQL building
npm run test:e2e                   # builds, starts the site on port 3100, runs Playwright
```

The Playwright tests run in Chromium at three sizes (phone 390x844, iPad 820x1180, desktop 1280x900) against `next start` with the local PostgreSQL backend. They run axe-core with the tags wcag2a, wcag2aa, wcag2aaa, wcag21a, wcag21aa, wcag22aa and best-practice on the public pages, the search states listed in `e2e/a11y.spec.ts`, the sign-in form and the signed-in admin screens; they also cover keyboard-only paths, printing the pocket card to one Letter page, the nomination form and the admin forms. A small local server stands in for YouTube's oEmbed answer and browser requests to any other host are refused, so tests never reach the network. Rows the tests add (their titles and names start with "E2E") are removed when the run ends. A made-up staged run for the admin comparison table is read from `e2e/fixtures/refresh-status-staged.json` when the page address has `?status_fixture=staged`, and only in the local test setup.

Screen reader checks with NVDA are done by hand on Windows, since they cannot run in a script.
