"""Main CLI entrypoint for the GlobalSpineEvidence.org CMS Medicare ETL pipeline."""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

import pandas as pd
import psycopg2

from etl.config import DEFAULT_MIN_YEAR
from etl.discover import (
    discover_cms_prov_svc_releases,
    discover_dac_ndf_release,
    discover_zip_sources,
    remote_identity,
)
from etl.load import (
    apply_sql_migrations,
    load_to_staging_and_optionally_publish,
    publish_existing_run,
)
from etl.transform import (
    build_all_tables,
    cached_download,
    extract_cms_year,
    load_dac_records_for_npis,
    load_zip_centroids,
)


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="Ingest CMS Medicare spine surgery datasets into PostgreSQL / Supabase."
    )
    p.add_argument(
        "--database-url",
        default=os.environ.get("DATABASE_URL"),
        help="PostgreSQL connection string (defaults to DATABASE_URL environment variable).",
    )
    p.add_argument(
        "--min-year",
        type=int,
        default=DEFAULT_MIN_YEAR,
        help=f"Earliest CMS release year to include (default: {DEFAULT_MIN_YEAR}).",
    )
    p.add_argument(
        "--years",
        type=str,
        default=None,
        help="Comma-separated list of explicit years to load (overrides --min-year), e.g., 2019,2020,2021,2022,2023,2024.",
    )
    p.add_argument(
        "--cache-dir",
        type=Path,
        default=Path("data_cache"),
        help="Local cache folder for downloaded ZIP centroids, DAC NDF, and filtered yearly CSVs.",
    )
    p.add_argument(
        "--sql-dir",
        type=Path,
        default=Path(__file__).resolve().parent.parent / "sql",
        help="Directory holding 001_schema.sql and 002_views_and_functions.sql.",
    )
    p.add_argument(
        "--apply-schema",
        action="store_true",
        help="Apply sql/001_schema.sql and sql/002_views_and_functions.sql before loading.",
    )
    p.add_argument(
        "--stage-only",
        action="store_true",
        help="Load into etl_staging.* and record pre-publish comparison without touching live public tables.",
    )
    p.add_argument(
        "--publish-run",
        type=str,
        default=None,
        help="Publish an existing staged run UUID atomically without re-running extraction.",
    )
    p.add_argument(
        "--allow-year-range-change",
        action="store_true",
        help=(
            "Allow a publish that drops a calendar year that is live now. Without it, publishing "
            "refuses any run that would remove a live year (protects routine refreshes)."
        ),
    )
    p.add_argument(
        "--summary-out",
        type=Path,
        default=None,
        help="Optional path to write a JSON run summary.",
    )
    p.add_argument(
        "--notes",
        type=str,
        default=None,
        help="Optional note stored on public.etl_runs.",
    )
    return p.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if not args.database_url:
        print("ERROR: --database-url or DATABASE_URL environment variable is required.", file=sys.stderr)
        return 2

    t_start = time.time()
    # The database connection is opened only for the steps that use it. Downloads and the
    # transformation can take half an hour on a cold run, and an idle pooled connection may
    # be closed in that time, so the bulk load opens a fresh connection when it starts.
    conn = psycopg2.connect(args.database_url)
    try:
        if args.apply_schema:
            applied = apply_sql_migrations(conn, args.sql_dir)
            print(f"Applied SQL migrations: {', '.join(applied)}", flush=True)
        else:
            with conn.cursor() as cur:
                cur.execute("SELECT 1")

        if args.publish_run:
            result = publish_existing_run(conn, args.publish_run, allow_year_change=args.allow_year_range_change)
            print(json.dumps(result, indent=2), flush=True)
            if args.summary_out:
                args.summary_out.parent.mkdir(parents=True, exist_ok=True)
                args.summary_out.write_text(json.dumps(result, indent=2), encoding="utf-8")
            return 0
    finally:
        conn.close()

    explicit_years = None
    if args.years:
        explicit_years = [int(y.strip()) for y in args.years.split(",") if y.strip()]

    print("1. Discovering official CMS and ZIP geolocation sources...", flush=True)
    cms_releases = discover_cms_prov_svc_releases(min_year=args.min_year, years=explicit_years)
    if not cms_releases:
        raise RuntimeError("No CMS Provider & Service CSV releases matched the requested years.")
    found_years = {r.year for r in cms_releases}
    if explicit_years:
        wanted_years = set(explicit_years)
    else:
        wanted_years = set(range(args.min_year, max(found_years) + 1))
    missing_years = sorted(wanted_years - found_years)
    if missing_years:
        raise RuntimeError(
            f"The CMS catalog has no Provider & Service release for year(s) {missing_years}; "
            "refusing to load an incomplete range."
        )
    dac_release = discover_dac_ndf_release()
    zip_sources = discover_zip_sources()

    print(
        f"   CMS years discovered: {[r.year for r in cms_releases]} | DAC modified: {dac_release.modified} | ZIP: {zip_sources['census_source']}",
        flush=True,
    )

    cache_dir: Path = args.cache_dir
    cache_dir.mkdir(parents=True, exist_ok=True)

    print("2. Loading U.S. ZIP5 geolocation centroids...", flush=True)
    census_identity = remote_identity(zip_sources["census_url"])
    census_zip, census_cache = cached_download(
        zip_sources["census_url"], cache_dir / Path(zip_sources["census_url"]).name, census_identity
    )
    geonames_identity = remote_identity(zip_sources["geonames_url"])
    geonames_zip, geonames_cache = cached_download(
        zip_sources["geonames_url"], cache_dir / "geonames_US.zip", geonames_identity
    )
    zip_df = load_zip_centroids(census_zip, zip_sources["census_source"], geonames_zip)
    print(
        f"   Loaded {len(zip_df):,} ZIP5 centroids (Census file {census_cache}, GeoNames file {geonames_cache}).",
        flush=True,
    )

    print("3. Extracting & filtering CMS Medicare Physician & Other Practitioners CSVs...", flush=True)
    year_frames: list[pd.DataFrame] = []
    year_stats: dict[str, Any] = {}
    for rel in cms_releases:
        filtered_path = cache_dir / f"filtered_prov_svc_{rel.year}.csv"
        df_yr, st_yr = extract_cms_year(rel, filtered_csv_path=filtered_path)
        if int(st_yr["primary_kept_rows"]) == 0:
            raise RuntimeError(
                f"CMS {rel.year} release produced no primary spine rows; refusing to load an empty year."
            )
        year_frames.append(df_yr)
        year_stats[str(rel.year)] = st_yr
        print(
            f"   [{rel.year}] mode={st_yr['source_mode']} kept={st_yr['primary_kept_rows']:,} "
            f"npis={st_yr['unique_npis']:,} addons_excl={st_yr['addon_excluded_rows']:,} ({st_yr['elapsed_sec']}s)",
            flush=True,
        )

    prov_svc_all = pd.concat(year_frames, ignore_index=True)
    target_npis = set(prov_svc_all["Rndrng_NPI"].astype(str).str.strip().unique())
    print(f"   Combined primary CPT rows: {len(prov_svc_all):,} across {len(target_npis):,} unique Type-1 NPIs.", flush=True)

    print("4. Reading CMS Doctors & Clinicians National Downloadable File (chunked NPI match)...", flush=True)
    dac_identity = {"url": dac_release.csv_url, "modified": dac_release.modified}
    dac_csv, dac_cache = cached_download(
        dac_release.csv_url, cache_dir / "DAC_NationalDownloadableFile.csv", dac_identity
    )
    print(f"   Clinician file {dac_cache} (modified {dac_release.modified}).", flush=True)
    dac_df, dac_stats = load_dac_records_for_npis(dac_csv, target_npis)
    print(
        f"   DAC scanned={dac_stats['dac_total_rows_scanned']:,} matched_rows={dac_stats['dac_matched_rows']:,} "
        f"matched_npis={dac_stats['dac_matched_unique_npis']:,}/{len(target_npis):,}",
        flush=True,
    )

    print("5. Building normalized tables (yearly metrics, pooled multi-year metrics, geocoded surgeons)...", flush=True)
    tables = build_all_tables(prov_svc_all, dac_df, zip_df)
    geocoded_cnt = int(tables["surgeons"]["latitude"].notna().sum())
    print(
        f"   surgeons={len(tables['surgeons']):,} (geocoded={geocoded_cnt:,}) | "
        f"cpt_yearly={len(tables['surgeon_cpt_yearly']):,} | "
        f"yearly_metrics={len(tables['surgeon_yearly_metrics']):,} | "
        f"multiyear_metrics={len(tables['surgeon_multiyear_metrics']):,}",
        flush=True,
    )

    source_metadata = {
        "cms_prov_svc": [
            {
                "year": r.year,
                "title": r.title,
                "csv_url": r.csv_url,
                "api_dataset_id": r.api_dataset_id,
                "modified": r.modified,
                "read_from": year_stats[str(r.year)]["source_mode"],
            }
            for r in cms_releases
        ],
        "cms_dac_ndf": {
            "title": dac_release.title,
            "csv_url": dac_release.csv_url,
            "modified": dac_release.modified,
            "released": dac_release.released,
            "file": dac_cache,
        },
        "zip_centroids": {
            **zip_sources,
            "census_identity": census_identity,
            "census_file": census_cache,
            "geonames_identity": geonames_identity,
            "geonames_file": geonames_cache,
        },
    }
    audit_counts = {
        "years": year_stats,
        "dac": dac_stats,
        "zip_centroids_loaded": len(zip_df),
        "surgeons_loaded": len(tables["surgeons"]),
        "surgeons_geocoded": geocoded_cnt,
        "surgeons_dac_matched": int((tables["surgeons"]["address_source"] == "dac_ndf").sum()),
        "surgeons_cms_fallback": int((tables["surgeons"]["address_source"] == "cms_prov_svc").sum()),
    }

    print("6. Bulk-loading via PostgreSQL COPY...", flush=True)
    conn = psycopg2.connect(args.database_url)
    try:
        load_res = load_to_staging_and_optionally_publish(
            conn=conn,
            tables=tables,
            years_included=[r.year for r in cms_releases],
            source_metadata=source_metadata,
            audit_counts=audit_counts,
            publish=not args.stage_only,
            notes=args.notes,
            allow_year_change=args.allow_year_range_change,
        )
    finally:
        conn.close()
    load_res["elapsed_total_sec"] = round(time.time() - t_start, 2)
    load_res["years_included"] = [r.year for r in cms_releases]
    load_res["source_metadata"] = source_metadata
    load_res["audit_counts"] = audit_counts

    print(f"DONE in {load_res['elapsed_total_sec']}s! Status={load_res['status']} run_id={load_res['run_id']}", flush=True)
    if args.summary_out:
        args.summary_out.parent.mkdir(parents=True, exist_ok=True)
        args.summary_out.write_text(json.dumps(load_res, indent=2, default=str), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
