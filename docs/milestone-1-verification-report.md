# GlobalSpineEvidence.org Milestone 1 verification report

Prepared by: Thomas Darby
Date: December 14, 2026
Scope: Milestone 1 (CMS Medicare data pipeline, PostgreSQL/Supabase schema, all three search SQL queries, per-procedure volumes, GitHub Actions yearly refresh workflow, and raw CMS spot-check verification)

## Summary

I built and tested the full Milestone 1 data pipeline against all six annual CMS Medicare Physician & Other Practitioners releases in the selected reporting period (2019 through 2024), the latest CMS Doctors and Clinicians National Downloadable File (modified October 30, 2026), and a combined U.S. ZIP5 centroid table built from the 2025 U.S. Census ZCTA Gazetteer and GeoNames U.S. postal codes.

Across 58,673,513 raw Medicare rows scanned in chunks with pandas, the pipeline excluded 59,999 multilevel add-on rows and loaded 46,501 primary index spine CPT rows covering 5,246 individual clinicians with Type-1 NPIs who met the Medicare filtering rules (2,476 listed under Orthopedic Surgery and 2,770 under Neurosurgery). Every record geocoded cleanly to latitude and longitude at load time (5,246 of 5,246, 100.0%). All three search RPC functions passed integrity and latency checks on PostgreSQL, and 9 sample surgeons matched live raw rows from the `data.cms.gov` API in every value the check compares, across all six calendar years.

The same data is now loaded into your Supabase project ("Bret Ferree", in the `globalspineevidence` organization). The table counts, yearly surgeon counts and procedure totals match the test database. All nine surgeon spot checks also passed on Supabase, and all three searches returned results through its public API.

## Data ingestion and filtering audit

The pipeline applies every filter from Section 2 and Section 3 of the Technical Specification before anything reaches the database: `Rndrng_Prvdr_Ent_Cd = 'I'`, `Rndrng_Prvdr_Type` in `('Orthopedic Surgery', 'Neurosurgery')`, `Place_Of_Srvc = 'F'`, exact inclusion of the 16 primary index spine CPT codes, and explicit exclusion of all 8 multilevel add-on codes (`63048`, `63035`, `22634`, `22632`, `22614`, `22840`, `22842`, `22853`). Python applies all three provider and setting filters and the CPT lists. PostgreSQL also checks the individual entity code, specialty, allowed CPT codes and minimum beneficiary count.

| Year | Raw CMS rows scanned | Entity = I | Ortho / Neuro | Facility (POS = F) | Add-on rows excluded | Primary CPT rows kept | Unique clinicians (NPIs) |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2019 | 10,140,228 | 9,704,223 | 337,960 | 100,837 | 11,074 | 9,079 | 3,845 |
| 2020 | 9,449,361 | 9,016,845 | 306,460 | 87,427 | 9,682 | 7,694 | 3,460 |
| 2021 | 9,886,177 | 9,288,371 | 317,934 | 89,405 | 9,983 | 7,830 | 3,499 |
| 2022 | 9,755,427 | 9,210,142 | 309,643 | 88,350 | 9,744 | 7,442 | 3,386 |
| 2023 | 9,660,647 | 9,123,559 | 306,009 | 88,876 | 9,736 | 7,235 | 3,302 |
| 2024 | 9,781,673 | 9,306,818 | 305,439 | 89,831 | 9,780 | 7,221 | 3,284 |
| **Total (2019 to 2024)** | **58,673,513** | **55,649,958** | **1,883,445** | **544,726** | **59,999** | **46,501** | **5,246 unique** |

The first four count columns show how many rows remain after each filter. The next two show the add-on rows excluded and the primary CPT rows retained. The last column counts distinct individual NPIs. The same counts are stored with each load in `public.etl_runs`.

Enrichment and geocoding results across the 5,246 clinicians:

- CMS Doctors and Clinicians National Downloadable File: 3,621,155 rows scanned in chunks, yielding 12,880 rows across 4,511 matched surgeons (86.0%). The directory shows the clinician file's practice address for 4,509 of them, with formatted phone numbers on 4,203 surgeons. For the 735 surgeons without a match in the clinician file, the directory uses the address and ZIP from their latest qualifying Medicare service record. These addresses may be out of date, and the files don't tell us why a match was missing. The other 2 matched surgeons are listed in the clinician file with a ZIP that isn't in the ZIP table, so they also show their Medicare service address. A surgeon's street address, ZIP and map position always come from the same record. The directory shows the clinician file's primary specialty when there is a match and the Medicare specialty otherwise. For 20 of the 4,511 matched clinicians, the clinician file's primary specialty is neither Orthopedic Surgery nor Neurosurgery (9 are listed under Neurology). One of them, NPI `1205308228`, is a physician assistant whom CMS filed under Neurosurgery in 2019. They are in the directory because the specification filters on the specialty in the Medicare file. Both specialties are stored, so Milestone 2 can leave such entries out if you prefer.
- Credentials: the directory keeps the credentials each file gives (`medicare_credentials` and `clinician_file_credentials`) and shows the clinician file's, or the Medicare file's when the clinician file has none. For 22 clinicians the two files name different degrees. In 21 cases one file says MD and the other DO, and NPI `1477525970` is MD in the 2019 and 2023 Medicare rows and PA in the clinician file. The files don't show which is right, so these 22 entries show no degree for now and are flagged with `credentials_conflict`, and `sql/003_verification_queries.sql` lists them. A "PA" after MD or DO, as in "MD PA", is read as a professional association, not a physician assistant.
- ZIP5 geolocation: 41,637 U.S. ZIP5 centroids loaded from the 2025 Census ZCTA Gazetteer supplemented by GeoNames U.S. postal codes for PO Box and institutional ZIPs. All 5,246 surgeons (100.0%) received valid `(latitude, longitude)` coordinates at load time.

The summary saved with each load records the exact source files, the modified date CMS or the Census Bureau gives for each, and whether each file was downloaded fresh or reused from the cache.

## Primary CPT code breakdown (2019 to 2024)

Every one of the 16 primary index CPT codes appears in the 2019 to 2024 window, and every reported `Tot_Srvcs` count across all 46,501 rows is an exact integer (zero fractional rows).

| CPT group | CPT code | Surgeon-year rows | Unique surgeons | Reported services (`Tot_Srvcs`) | Sum of reported beneficiary counts (`Tot_Benes`, counted separately for each surgeon, year and code) |
|---|---|---:|---:|---:|---:|
| Lumbar decompression-only | 63047 | 17,200 | 4,647 | 445,613 | 440,013 |
| Lumbar decompression-only | 63030 | 1,964 | 872 | 35,040 | 34,656 |
| Lumbar decompression-only | 63005 | 91 | 60 | 1,529 | 1,524 |
| Lumbar decompression-only | 63017 | 32 | 17 | 430 | 428 |
| Lumbar fusion | 22612 | 7,911 | 2,461 | 180,312 | 177,442 |
| Lumbar fusion | 22633 | 6,790 | 2,118 | 151,752 | 150,530 |
| Lumbar fusion | 22558 | 3,530 | 1,150 | 77,556 | 76,183 |
| Lumbar fusion | 22630 | 674 | 267 | 12,888 | 12,825 |
| Cervical decompression-only | 63045 | 715 | 355 | 10,603 | 10,543 |
| Cervical decompression-only | 63015 | 86 | 51 | 1,182 | 1,179 |
| Cervical decompression-only | 63020 | 8 | 4 | 144 | 141 |
| Cervical decompression-only | 63001 | 9 | 6 | 113 | 113 |
| Cervical disc replacement | 22856 | 88 | 39 | 1,659 | 1,636 |
| Cervical fusion (ACDF) | 22551 | 5,749 | 2,047 | 100,238 | 99,771 |
| Cervical fusion | 22600 | 1,390 | 670 | 20,638 | 20,348 |
| Cervical fusion | 22554 | 264 | 116 | 4,330 | 4,293 |

Pooled totals across 2019 to 2024: 482,612 lumbar decompressions, 422,508 lumbar fusions, 12,042 cervical decompressions, 125,206 cervical fusions (including 100,238 ACDF `22551` procedures tracked separately for Tab 3), and 1,659 cervical disc replacements (`22856`, tracked separately for Tab 3 and shown alongside cervical metrics on Tab 1). These figures count reported Medicare services. The public files don't identify individual operations or patients across codes and years.

## Database integrity and search query checks

On a local PostgreSQL 18 test database, I ran the schema migrations (`sql/001_schema.sql` and `sql/002_views_and_functions.sql`) twice in a row on an empty database and twice over the earlier version of the schema, and on both paths the live and staging tables ended with matching columns. I then loaded the full 2019 to 2024 dataset into `etl_staging.*` via PostgreSQL `COPY` (`--stage-only`), confirmed the pre-publish comparison JSON in `public.etl_runs`, and promoted the staged data atomically via `--publish-run`.

All database integrity assertions returned zero violations:

- Non-individual (`entity_type_code <> 'I'`) surgeon rows: 0
- Non-Orthopedic/Neurosurgery rows: 0
- Forbidden multilevel add-on CPT rows: 0
- Rows violating CMS `<11` (`tot_benes < 11`): 0
- Single-year or multi-year ratios calculated when numerator or denominator is NULL (not published): 0
- Ungeocoded surgeons: 0

Query latency and result checks across all three search tabs (tested on PostgreSQL over the full 5,246-surgeon dataset, including 300-mile bounding-box + Haversine searches):

| Search tab and test query | Matching rows returned | Elapsed time (ms) | Verified rules |
|---|---:|---:|---|
| Tab 1: Autocomplete `'Smith'` (limit 15) | 15 | 49.8 | Prefix + trigram ranking with city, state, specialty |
| Tab 1: Autocomplete `'John Smith'` (limit 15) | 15 | 57.8 | Multi-token match across first and last name |
| Tab 2: Motion-preserving Lumbar, ZIP `45202`, 50 mi | 5 | 4.0 | Exact ratio `> 3.0`, volume `>= 15`, sorted by exact ratio DESC then distance ASC |
| Tab 2: Motion-preserving Lumbar, ZIP `10001`, 300 mi | 100 (capped) | 11.3 | Bounding box + Haversine <= 300 mi |
| Tab 2: Motion-preserving Cervical, ZIP `10001`, 300 mi | 3 | 2.1 | Exact ratio `> 1.5`, volume `>= 15`, sorted by exact ratio DESC then distance ASC |
| Tab 3: Lumbar Decompression, ZIP `45202`, 50 mi | 49 | 4.5 | Sorted `procedure_volume DESC` beside overall Lumbar ratio |
| Tab 3: Posterior Cervical Decomp, ZIP `10001`, 300 mi | 50 (capped) | 5.6 | Sorted `procedure_volume DESC` beside overall Cervical ratio |
| Tab 3: Cervical Disc Replacement (`22856`), ZIP `90210`, 300 mi | 17 | 2.3 | Separate `22856` count beside overall Cervical ratio |
| Tab 3: ACDF (`22551`), ZIP `45202`, 50 mi | 18 | 2.4 | Exact `22551` count (distinct from `22554`/`22600`) |
| Tab 3: Lumbar Fusion, ZIP `60601`, 300 mi | 50 (capped) | 14.2 | Sorted `procedure_volume DESC` beside overall Lumbar ratio |

Tab 2 filters and sorts on the exact ratio and rounds only the displayed value. In a test, a surgeon at 604 decompressions to 201 fusions (3.005, displayed as 3.00) appeared in Tab 2, and the same surgeon at 603 to 201 (exactly 3.00) did not. A test search from a point in the Aleutians, near the 180th meridian, found a test surgeon placed 8.5 miles away on the other side of the line.

Name search ignores a leading "Dr." and trailing credentials or suffixes such as "MD" or "Jr.", so "Dr. Bret Ferree" and "Bret Ferree, MD" both find Bret Ferree, MD. In a test over the whole directory on December 14, searching "Dr." plus each clinician's first and last name found all 5,246 records among the first 15 suggestions, and so did searching each name exactly as the directory displays it (5,246 of 5,246).

### Refresh safeguards

I also tested on the test database what happens when a refresh goes wrong:

- Only one staged run can wait for review at a time. When a second run was staged, the first was marked superseded, and an attempt to publish it was refused with the live data unchanged. The second run then published normally.
- A run staged without 2019 was refused at publish because it would have removed a year that is live, and the live data stayed as it was. Dropping a year on purpose needs the separate `--allow-year-range-change` option.
- A request that included a year CMS hasn't published (2031) stopped before anything was loaded. The pipeline also refuses a year that comes back with no qualifying rows.
- Staging and publishing take the same database lock, so only one run can change the staging or live tables at a time.
- On a fresh database, an ordinary database user can't run `publish_etl_run` or `compute_staging_comparison`.
- Unit tests cover a source file that lists the same surgeon, CPT code and place of service twice (the load is refused), a download that fails partway (the year restarts with fresh counts), cached source files (reused only when the source reports the same version and a cached yearly extract still holds the rows recorded when it was made), address consistency (street address, ZIP and map position come from one record), credentials that disagree between the two files, and the post-publish check of Tab 2 on the exact counts.

The refresh on GitHub has two more safeguards. The refresh checks the database connection when it starts, closes it during the downloads and opens a fresh one for the load, so a long download doesn't hold an idle connection. The GitHub workflow allows two hours for a run. After a publish, the spot check fails if a Tab 2 result misses its threshold on the exact counts, or if the name search or a Tab 3 test search near ZIP 45202 comes back empty.

## Live load into your Supabase project

On December 14, the pipeline reloaded the full 2019 to 2024 dataset into your Supabase project (PostgreSQL 17, US West region) the same way the yearly refresh will: staged first with `--stage-only` (run `4369cd8b-0d0d-4235-a755-f20402b3b643`), comparison summary checked, then published in one transaction. Compared with the earlier load, every count and procedure figure is the same. Only the credential shown after 148 names changed: the 22 flagged entries above now show none, and 126 entries whose clinician-file record has no credential now show the Medicare file's.

- Rows loaded: 41,637 ZIP5 centroids, 5,246 surgeons, 46,501 CPT rows, 20,776 surgeon-year rows and 5,246 multi-year rows. These counts, every staged procedure total and every per-year surgeon count are identical to the test database.
- `sql/003_verification_queries.sql` returned the same rows and values on Supabase as on the test database, with zero integrity violations.
- The live CMS spot check (`etl/spot_check.py`) passed 9 of 9 surgeons against the Supabase tables, checking exactly the years of the published run (2019 to 2024).
- Server time on Supabase for the heaviest searches, measured with PostgreSQL `EXPLAIN ANALYZE`: Tab 1 autocomplete 71.4 ms, Tab 2 Lumbar within 300 miles 23.8 ms, Tab 3 Lumbar Fusion within 300 miles 23.3 ms. Network time to the visitor's browser comes on top of these.
- Through Supabase's public REST API with the project's public (anon) key, all three search functions returned results. For example, Tab 1 finds "Bret Ferree, MD" for the search "ferree".
- Access rules: Row Level Security is on for every public table, and the website's visitor roles can only read the directory tables. With the public key, attempts to delete or insert rows, to read the load history in `etl_runs`, or to call `publish_etl_run` were all refused. Signed-in website accounts can't read the load history either; only the server-side service key can. Supabase gives the visitor roles write rights on new tables by default, so the schema revokes them, and the read-only rule holds in the table grants as well as in the policies.

## Live CMS spot-check verification

To confirm accuracy independently of the ETL code, `etl/spot_check.py` selected 9 diverse surgeons spanning five edge-case categories (high-ratio Orthopedic Lumbar, high-ratio Neurosurgical Lumbar, motion-preserving Cervical, Cervical Disc Replacement + ACDF, and surgeons with no published lumbar fusion count) and pulled every raw row for each NPI directly from the live `data.cms.gov` Data API across all six years (2019 to 2024).

All nine surgeons passed the comparison. The script found no differences in the yearly procedure counts, ratios, percentages and suppression flags it checked, or in the pooled procedure counts, ratios, percentages and coverage counts, including the separate ACDF and disc replacement counts.

| Surgeon (NPI) | Specialty & location | Category | Add-on rows excluded (2019 to 2024) | Pooled Lumbar (Decomp / Fusion / Ratio) | Pooled Cervical (Decomp / Fusion / ACDF / CDR / Ratio) | Result |
|---|---|---|---|---|---|---|
| Willie Edwards Jr., MD (`1134129216`) | Orthopedic Surgery, Florence, SC | High-ratio Lumbar (Ortho) | 19 (`22840, 22842, 22853, 63048`) | 512 / 167 / 3.07 (75.4%) | not published / 138 / 138 / not published / N/A | Exact match |
| Frank Bono, DO (`1124094966`) | Orthopedic Surgery, Tampa, FL | High-ratio Lumbar (Ortho) | 15 (`22840, 22853, 63048`) | 521 / 156 / 3.34 (77.0%) | not published / 27 / 27 / not published / N/A | Exact match |
| Stephen Dalrymple, MD (`1265473516`) | Neurosurgery, New Bern, NC | High-ratio Lumbar (Neuro) | 24 (`22614, 22634, 22840, 22842, 22853, 63048`) | 666 / 182 / 3.66 (78.5%) | 13 / 259 / 246 / not published / 0.05 (4.8%) | Exact match |
| Jonathan Citow, MD (`1093703571`) | Neurosurgery, Libertyville, IL | High-ratio Lumbar (Neuro) | 25 (`22614, 22634, 22842, 22853, 63048`) | 613 / 148 / 4.14 (80.6%) | not published / 237 / 237 / not published / N/A | Exact match |
| Donald Hilton, MD (`1760483291`) | Neurosurgery, San Antonio, TX | Motion-preserving Cervical | 6 (`63048`) | 1,111 / not published / N/A | 226 / 11 / 11 / not published / 20.55 (95.4%) | Exact match |
| Gordon Tang, MD (`1063481588`) | Neurosurgery, Jonesboro, AR | Motion-preserving Cervical | 24 (`22614, 22840, 22842, 22853, 63048`) | 225 / 30 / 7.50 (88.2%) | 81 / 51 / 39 / not published / 1.59 (61.4%) | Exact match |
| Alexandre Rasouli, MD (`1528252905`) | Orthopedic Surgery, Beverly Hills, CA | Cervical CDR + ACDF | 22 (`22614, 22840, 22842, 22853, 63035, 63048`) | 420 / 780 / 0.54 (35.0%) | not published / 15 / 15 / 163 / N/A | Exact match |
| Catherine Gallo, MD (`1477536100`) | Neurosurgery, Eugene, OR | Cervical CDR + ACDF | 12 (`22840, 22853, 63048`) | 282 / 185 / 1.52 (60.4%) | not published / 144 / 144 / 128 / N/A | Exact match |
| Raymond Tien, MD (`1073518551`) | Neurosurgery, Bend, OR | No published lumbar fusion count | 6 (`63048`) | 640 / not published / N/A | 55 / not published / not published / not published / N/A | Exact match |

Two details from these spot checks show the filtering logic working as specified. For Stephen Dalrymple, MD (`1265473516`), 2019 cervical fusion totaled 67 (54 ACDF `22551` plus 13 posterior cervical fusion `22600`), so his multi-year `cervical_fusion` is 259 while his Tab 3 `cervical_acdf` (`22551` only) is 246. For Frank Bono, DO (`1124094966`), CMS published 37 lumbar decompressions in 2019 and no lumbar fusion count, so his 2019 ratio is N/A. His pooled ratio of 3.34 divides six years of reported decompressions (521) by five years of reported fusions (156). Missing counts can affect the ranking. In some cases, CMS reports the two procedures in entirely different years. The next section has the figures.

## Clinical data note for Milestone 2: surgeons with no published fusion counts

Applying the Tab 2 eligibility rules to the full directory turned up two patterns worth your input before we finalize the Milestone 2 interface.

Under the specification's rule (the ratio is N/A whenever either pooled count is missing), 486 lumbar surgeons qualify for Tab 2 (`lumbar_ratio > 3.0`, `lumbar_total >= 15`) and 13 cervical surgeons qualify (`cervical_ratio > 1.5`, `cervical_total >= 15`).

Another 954 surgeons in the lumbar group and 16 in the cervical group had at least 15 reported decompression services across 2019 to 2024 and no published fusion counts for that region. CMS applies its privacy threshold to each procedure code separately, so we can't tell how many fusions these surgeons performed. Donald Hilton, MD (`1760483291`, 1,111 lumbar decompressions and no published lumbar fusion counts) and Raymond Tien, MD (`1073518551`, 640 lumbar decompressions and no published lumbar fusion counts) are examples from the spot check above; Bret Ferree, MD (`1548601461`, 194 lumbar decompressions and no published lumbar fusion counts) falls into the same group. With no fusion count to divide by, these surgeons have no ratio, so Tab 2 leaves them out under the specification.

For Milestone 2, we can either keep Tab 2 limited to surgeons with a numeric ratio, or add an optional toggle or second section on Tab 2 for surgeons with at least 15 reported decompressions and no published fusion counts for that region.

### How complete the pooled ratios are

The pooled ratio follows the specification: it divides all reported decompressions by all reported fusions across 2019 to 2024. CMS publishes each count only in the years it clears the privacy threshold, so the two sums often cover different years. For 471 of the 486 lumbar Tab 2 surgeons and all 13 cervical ones, at least one year in the surgeon's span is missing one of the two counts. For 14 of the lumbar surgeons and 1 of the cervical ones, no single year has both counts published.

Two examples:

- Ferhan Asghar, MD (`1831157007`, 1.4 miles from ZIP 45202) has published lumbar decompressions for 2019, 2020 and 2023 (39 in total) and a published lumbar fusion count only for 2024 (11). His pooled ratio of 3.55 compares years that don't overlap at all.
- Donald Hilton, MD has published cervical decompressions in all six years (226) and a cervical fusion count only for 2020 (11), so his pooled cervical ratio is 20.55. In 2020, the one year with both counts, the ratio was 27 to 11, or 2.45.

If we kept only the years where both counts were published, 393 of the 486 lumbar surgeons would fall to 3.0 or below and 79 would stay above it. For cervical, 11 of the 13 would fall to 1.5 or below and 1 would stay above it. That method has its own bias: a fusion count appears only in years with enough fusion patients, so it leans toward lower ratios. The pooled method can overstate a surgeon's ratio, and the shared-years method can understate it.

Each multi-year record keeps the number of years each count was published and the number of years both were published, and the Tab 2 and Tab 3 searches return these with every result. Milestone 2 can use them to show a short note beside a ratio built from partial years, or to require a minimum number of shared years. Which approach would you like: keep the pooled ratio with a coverage note, require a minimum number of years with both counts, or switch Tab 2 to the shared-years ratio? None of these needs a database rebuild.

## Account setup and deployment checklist

- GitHub repository (`bretferree/global-spine-evidence`): collaborator invite accepted with write access verified; full Milestone 1 codebase, SQL migrations, unit tests, and `.github/workflows/cms-annual-refresh.yml` are packaged and ready for push.
- Supabase project ("Bret Ferree", organization `globalspineevidence`): invite accepted; schema, views, RPC functions and the full 2019 to 2024 dataset are loaded, published and verified (see "Live load into your Supabase project" above). Your database password was not needed for this and stays with you.
- GitHub Actions secret: the repository secret `SUPABASE_DATABASE_URL`, which the yearly refresh and later the Milestone 2 admin page use, is in place in your repository. GitHub doesn't show a saved secret's value, so the connection string gets its first real test when the refresh first runs on GitHub. If that run can't connect, the value to check is the Session pooler connection string from the Supabase dashboard (Connect button, then Session pooler) with the password placeholder replaced by your database password and `?sslmode=require` added at the end. If the password contains special characters such as `@`, `/` or `#`, use their URL-encoded forms (`%40`, `%2F` or `%23`). GitHub's runners cannot reach Supabase's direct connection address, so the Session pooler string is the one to use. The README's "GitHub Actions yearly refresh setup" section has the steps.
- Yearly refresh: the workflow is scheduled to stage a refresh on June 15, and a staged run goes live only after someone publishes it. GitHub disables scheduled runs after 60 days of inactivity in a public repository, so check the Actions tab before June 15 and enable the workflow again if needed.
