"""Independent spot-check verification against live CMS Data API rows and database queries."""

from __future__ import annotations

import argparse
import json
import os
import sys
from decimal import Decimal
from pathlib import Path
from typing import Any

import psycopg2
import psycopg2.extras

from etl.config import (
    ACDF_CPT_CODE,
    ALLOWED_PROVIDER_TYPES,
    CERVICAL_CDR_CPT_CODE,
    CPT_TO_GROUP,
    EXCLUDED_ADDON_CPTS,
    PRIMARY_INDEX_CPTS,
    REQUIRED_ENTITY_TYPE_CODE,
    REQUIRED_PLACE_OF_SERVICE,
)
from etl.discover import discover_cms_prov_svc_releases, fetch_json
from etl.transform import round_pct, round_ratio


def fetch_raw_cms_rows_for_npi(api_dataset_id: str, npi: str) -> list[dict[str, Any]]:
    """Fetch all raw CMS Provider & Service rows for one NPI directly from data.cms.gov Data API."""
    # The filter's square brackets are percent-encoded so the curl fallback reads them literally
    url = f"https://data.cms.gov/data-api/v1/dataset/{api_dataset_id}/data?filter%5BRndrng_NPI%5D={npi}&size=500"
    data = fetch_json(url, timeout=45)
    if not isinstance(data, list):
        raise RuntimeError(f"Unexpected CMS API payload for NPI {npi}: {type(data)}")
    return data


def tab2_rule_problems(
    rows: list[dict[str, Any]],
    min_ratio: Decimal,
    max_distance: float,
    min_volume: int = 15,
) -> list[str]:
    """Check Tab 2 results against its rules on the exact pooled counts, never the rounded ratio.

    A row qualifies when decompressions > min_ratio x fusions (so 604 / 201, displayed as 3.00,
    qualifies for the 3.0 threshold), and rows run from the highest exact ratio down, nearer
    surgeons first on ties.
    """
    problems: list[str] = []
    keys: list[tuple[Decimal, float]] = []
    for row in rows:
        d, f = row.get("decomp_volume"), row.get("fusion_volume")
        if d is None or f is None or int(f) <= 0:
            problems.append(f"NPI {row.get('npi')}: Tab 2 row without both pooled counts")
            continue
        if not Decimal(int(d)) > min_ratio * Decimal(int(f)):
            problems.append(f"NPI {row.get('npi')}: exact ratio {d}/{f} is not above {min_ratio}")
        if row.get("total_volume") is None or int(row["total_volume"]) < min_volume:
            problems.append(f"NPI {row.get('npi')}: total volume {row.get('total_volume')} below {min_volume}")
        if float(row["distance_miles"]) > max_distance:
            problems.append(f"NPI {row.get('npi')}: {row['distance_miles']} miles is beyond {max_distance}")
        keys.append((Decimal(int(d)) / Decimal(int(f)), float(row["distance_miles"])))
    for i in range(1, len(keys)):
        (r0, d0), (r1, d1) = keys[i - 1], keys[i]
        if r1 > r0 or (r1 == r0 and d1 < d0):
            problems.append(f"Tab 2 rows {i} and {i + 1} are out of order (exact ratio DESC, then distance ASC)")
    return problems


def recompute_from_raw_cms_rows(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Independently compute filtered counts, excluded add-on counts, and ratios from raw CMS rows."""
    kept: list[dict[str, Any]] = []
    addon_rows: list[dict[str, Any]] = []
    non_facility_spine_rows = 0

    for r in rows:
        ent = str(r.get("Rndrng_Prvdr_Ent_Cd", "")).strip()
        spec = str(r.get("Rndrng_Prvdr_Type", "")).strip()
        pos = str(r.get("Place_Of_Srvc", "")).strip()
        cpt = str(r.get("HCPCS_Cd", "")).strip().upper()

        if ent != REQUIRED_ENTITY_TYPE_CODE or spec not in ALLOWED_PROVIDER_TYPES:
            continue
        if pos != REQUIRED_PLACE_OF_SERVICE:
            if cpt in PRIMARY_INDEX_CPTS:
                non_facility_spine_rows += 1
            continue
        if cpt in EXCLUDED_ADDON_CPTS:
            addon_rows.append(r)
            continue
        if cpt in PRIMARY_INDEX_CPTS:
            benes = int(round(float(r["Tot_Benes"])))
            if benes >= 11:
                kept.append(r)

    sums: dict[str, int] = {}
    acdf = None
    for r in kept:
        cpt = str(r["HCPCS_Cd"]).strip().upper()
        grp = CPT_TO_GROUP[cpt]
        srvcs = int(round(float(r["Tot_Srvcs"])))
        sums[grp] = sums.get(grp, 0) + srvcs
        if cpt == ACDF_CPT_CODE:
            acdf = (acdf or 0) + srvcs

    ld = sums.get("lumbar_decomp")
    lf = sums.get("lumbar_fusion")
    cd = sums.get("cervical_decomp")
    cf = sums.get("cervical_fusion")
    ccdr = sums.get("cervical_cdr")

    return {
        "raw_row_count": len(rows),
        "primary_kept_rows": len(kept),
        "addon_excluded_rows": len(addon_rows),
        "addon_codes_seen": sorted({str(r["HCPCS_Cd"]).strip() for r in addon_rows}),
        "non_facility_spine_rows_excluded": non_facility_spine_rows,
        "lumbar_decomp": ld,
        "lumbar_fusion": lf,
        "lumbar_total": None if (ld is None and lf is None) else (ld or 0) + (lf or 0),
        "lumbar_ratio": str(round_ratio(ld, lf)) if round_ratio(ld, lf) is not None else None,
        "lumbar_decomp_pct": str(round_pct(ld, lf)) if round_pct(ld, lf) is not None else None,
        "cervical_decomp": cd,
        "cervical_fusion": cf,
        "cervical_acdf": acdf,
        "cervical_cdr": ccdr,
        "cervical_total": None if (cd is None and cf is None) else (cd or 0) + (cf or 0),
        "cervical_ratio": str(round_ratio(cd, cf)) if round_ratio(cd, cf) is not None else None,
        "cervical_decomp_pct": str(round_pct(cd, cf)) if round_pct(cd, cf) is not None else None,
    }


def select_diverse_sample_npis(conn: psycopg2.extensions.connection) -> list[tuple[str, str]]:
    """Choose a stratified set of real surgeons covering every edge case for manual spot-check."""
    samples: list[tuple[str, str]] = []
    seen: set[str] = set()

    queries = [
        (
            "high_ratio_lumbar_ortho",
            """
            SELECT s.npi FROM public.surgeons s
            JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
            WHERE s.cms_specialty = 'Orthopedic Surgery'
              AND m.lumbar_ratio > 3.0 AND m.lumbar_total >= 80
              AND m.years_active >= 4 AND s.address_source = 'dac_ndf'
            ORDER BY m.lumbar_total DESC, s.npi ASC LIMIT 2
            """,
        ),
        (
            "high_ratio_lumbar_neuro",
            """
            SELECT s.npi FROM public.surgeons s
            JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
            WHERE s.cms_specialty = 'Neurosurgery'
              AND m.lumbar_ratio > 3.0 AND m.lumbar_total >= 80
              AND m.years_active >= 4 AND s.address_source = 'dac_ndf'
            ORDER BY m.lumbar_total DESC, s.npi ASC LIMIT 2
            """,
        ),
        (
            "motion_preserving_cervical",
            """
            SELECT s.npi FROM public.surgeons s
            JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
            WHERE m.cervical_ratio > 1.5 AND m.cervical_total >= 40
              AND m.years_active >= 3
            ORDER BY m.cervical_total DESC, s.npi ASC LIMIT 2
            """,
        ),
        (
            "cervical_cdr_and_acdf",
            """
            SELECT s.npi FROM public.surgeons s
            JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
            WHERE m.cervical_cdr_total IS NOT NULL
              AND m.cervical_acdf_total IS NOT NULL
            ORDER BY m.cervical_cdr_total DESC, s.npi ASC LIMIT 2
            """,
        ),
        (
            "suppressed_single_year_lumbar",
            """
            SELECT s.npi FROM public.surgeons s
            JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
            WHERE m.lumbar_decomp_total IS NOT NULL
              AND m.lumbar_fusion_total IS NULL
              AND m.lumbar_decomp_total >= 40
            ORDER BY m.lumbar_decomp_total DESC, s.npi ASC LIMIT 2
            """,
        ),
    ]

    with conn.cursor() as cur:
        for category, sql in queries:
            cur.execute(sql)
            for (npi,) in cur.fetchall():
                if npi not in seen:
                    seen.add(npi)
                    samples.append((category, npi))
    return samples


def published_years(conn: psycopg2.extensions.connection) -> list[int]:
    """Return the calendar years of the run that is live now."""
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT years_included FROM public.etl_runs
            WHERE status = 'published'
            ORDER BY published_at DESC NULLS LAST
            LIMIT 1
            """
        )
        row = cur.fetchone()
    if not row or not row[0]:
        raise RuntimeError("No published ETL run found in public.etl_runs; nothing to verify.")
    return sorted(int(y) for y in row[0])


def verify_database(conn: psycopg2.extensions.connection, years: list[int] | None = None) -> dict[str, Any]:
    """Run integrity checks, all 3 search tab RPC tests, and live CMS API spot checks.

    Without `years`, the years checked are exactly those of the published run.
    """
    report: dict[str, Any] = {"integrity": {}, "search_tests": {}, "spot_checks": [], "all_passed": True}
    if years is None:
        years = published_years(conn)
    report["years_verified"] = list(years)

    # 1. Integrity assertions
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(
            """
            SELECT
                (SELECT COUNT(*) FROM public.zip_centroids) AS zip_centroids_count,
                (SELECT COUNT(*) FROM public.surgeons) AS surgeons_count,
                (SELECT COUNT(*) FROM public.surgeons WHERE entity_type_code <> 'I') AS invalid_entity_rows,
                (SELECT COUNT(*) FROM public.surgeons WHERE cms_specialty NOT IN ('Orthopedic Surgery', 'Neurosurgery')) AS invalid_specialty_rows,
                (SELECT COUNT(*) FROM public.surgeon_cpt_yearly) AS cpt_yearly_rows,
                (SELECT COUNT(*) FROM public.surgeon_cpt_yearly WHERE tot_benes < 11) AS violated_suppression_rows,
                (SELECT COUNT(*) FROM public.surgeon_cpt_yearly
                 WHERE hcpcs_cd IN ('63048','63035','22634','22632','22614','22840','22842','22853')) AS forbidden_addon_rows,
                (SELECT COUNT(*) FROM public.surgeon_yearly_metrics
                 WHERE (lumbar_decomp IS NULL OR lumbar_fusion IS NULL) AND lumbar_ratio IS NOT NULL) AS bad_yearly_lumbar_ratios,
                (SELECT COUNT(*) FROM public.surgeon_yearly_metrics
                 WHERE (cervical_decomp IS NULL OR cervical_fusion IS NULL) AND cervical_ratio IS NOT NULL) AS bad_yearly_cervical_ratios,
                (SELECT COUNT(*) FROM public.surgeon_multiyear_metrics
                 WHERE (lumbar_decomp_total IS NULL OR lumbar_fusion_total IS NULL) AND lumbar_ratio IS NOT NULL) AS bad_multi_lumbar_ratios,
                (SELECT COUNT(*) FROM public.surgeon_multiyear_metrics
                 WHERE (cervical_decomp_total IS NULL OR cervical_fusion_total IS NULL) AND cervical_ratio IS NOT NULL) AS bad_multi_cervical_ratios,
                (SELECT COUNT(*) FROM public.surgeons WHERE latitude IS NOT NULL AND longitude IS NOT NULL) AS geocoded_surgeons,
                (SELECT COUNT(*) FROM public.surgeons WHERE address_source = 'dac_ndf') AS dac_matched_surgeons
            """
        )
        integ = dict(cur.fetchone())
        report["integrity"] = integ

        for zero_field in (
            "invalid_entity_rows",
            "invalid_specialty_rows",
            "violated_suppression_rows",
            "forbidden_addon_rows",
            "bad_yearly_lumbar_ratios",
            "bad_yearly_cervical_ratios",
            "bad_multi_lumbar_ratios",
            "bad_multi_cervical_ratios",
        ):
            if integ[zero_field] != 0:
                report["all_passed"] = False

        # Yearly breakdown
        cur.execute(
            """
            SELECT data_year, COUNT(DISTINCT npi) AS active_surgeons,
                   SUM(COALESCE(lumbar_decomp, 0)) AS lumbar_decomp,
                   SUM(COALESCE(lumbar_fusion, 0)) AS lumbar_fusion,
                   SUM(COALESCE(cervical_decomp, 0)) AS cervical_decomp,
                   SUM(COALESCE(cervical_fusion, 0)) AS cervical_fusion,
                   SUM(COALESCE(cervical_acdf, 0)) AS cervical_acdf,
                   SUM(COALESCE(cervical_cdr, 0)) AS cervical_cdr
            FROM public.surgeon_yearly_metrics
            GROUP BY data_year
            ORDER BY data_year
            """
        )
        report["yearly_summary"] = [dict(r) for r in cur.fetchall()]

        # 2. Search Tab 1, 2, 3 live query checks
        cur.execute("SELECT * FROM public.search_surgeons_autocomplete('Smith', 5)")
        tab1_auto = [dict(r) for r in cur.fetchall()]

        cur.execute("SELECT * FROM public.search_motion_preserving_surgeons('45202', 50, 'lumbar', NULL, 15, 5, 0)")
        tab2_lumbar = [dict(r) for r in cur.fetchall()]

        cur.execute("SELECT * FROM public.search_motion_preserving_surgeons('10001', 100, 'cervical', NULL, 15, 5, 0)")
        tab2_cervical = [dict(r) for r in cur.fetchall()]

        tab3_results: dict[str, list[dict[str, Any]]] = {}
        for proc_key, zip_code, rad in [
            ("lumbar_decomp", "45202", 50),
            ("cervical_decomp", "10001", 100),
            ("cervical_cdr", "10001", 300),
            ("acdf", "45202", 50),
            ("lumbar_fusion", "45202", 50),
        ]:
            cur.execute(
                "SELECT * FROM public.search_highest_volume_by_procedure(%s, %s, %s, 5, 0)",
                (zip_code, rad, proc_key),
            )
            tab3_results[proc_key] = [dict(r) for r in cur.fetchall()]

        report["search_tests"] = {
            "tab1_autocomplete_smith_count": len(tab1_auto),
            "tab1_autocomplete_sample": tab1_auto[:3],
            "tab2_lumbar_45202_50mi_top5": tab2_lumbar,
            "tab2_cervical_10001_100mi_top5": tab2_cervical,
            "tab3_by_procedure_top3": {k: v[:3] for k, v in tab3_results.items()},
        }

        # Search rules. Tab 2 is checked on the exact pooled counts; an empty Tab 2 result is
        # allowed (no surgeon nearby may qualify), but the name search and the Tab 3 searches
        # around Cincinnati always have results in this data, so an empty one is a failure.
        search_problems: list[str] = []
        search_problems += tab2_rule_problems(tab2_lumbar, Decimal("3.0"), 50.0)
        search_problems += tab2_rule_problems(tab2_cervical, Decimal("1.5"), 100.0)
        for proc_key, rows in tab3_results.items():
            vols = [r["procedure_volume"] for r in rows]
            if vols != sorted(vols, reverse=True):
                search_problems.append(f"Tab 3 {proc_key} not sorted by volume DESC: {vols}")
        if not tab1_auto:
            search_problems.append("Tab 1 autocomplete for 'Smith' returned no rows")
        for proc_key in ("lumbar_decomp", "acdf", "lumbar_fusion"):
            if not tab3_results[proc_key]:
                search_problems.append(f"Tab 3 {proc_key} within 50 miles of 45202 returned no rows")
        report["search_problems"] = search_problems
        if search_problems:
            report["all_passed"] = False

    # 3. Live CMS Data API spot-check against raw CMS rows across all years for sampled surgeons
    releases = discover_cms_prov_svc_releases(years=years)
    api_ids = {r.year: r.api_dataset_id for r in releases if r.api_dataset_id}
    missing_api = sorted(set(years) - set(api_ids))
    if missing_api:
        raise RuntimeError(
            f"No CMS Data API dataset found for year(s) {missing_api}; cannot verify those years."
        )
    samples = select_diverse_sample_npis(conn)
    report["sample_categories"] = sorted({c for c, _ in samples})
    if not samples:
        report["all_passed"] = False
        report["search_problems"].append("No surgeons were found to spot-check")

    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        for category, npi in samples:
            cur.execute("SELECT public.get_surgeon_profile(%s) AS profile", (npi,))
            profile = cur.fetchone()["profile"]
            db_yearly = {row["data_year"]: row for row in profile["yearly"]}

            mismatches: list[str] = []
            year_checks: list[dict[str, Any]] = []
            pooled_ld = 0
            pooled_ld_any = False
            pooled_lf = 0
            pooled_lf_any = False
            pooled_cd = 0
            pooled_cd_any = False
            pooled_cf = 0
            pooled_cf_any = False
            pooled_ca = 0
            pooled_ca_any = False
            pooled_ccdr = 0
            pooled_ccdr_any = False
            total_addons_excluded = 0
            years_with_rows: list[int] = []
            lumbar_both_years = 0
            cervical_both_years = 0
            n_ld = n_lf = n_cd = n_cf = 0

            for yr in sorted(api_ids.keys()):
                raw_rows = fetch_raw_cms_rows_for_npi(api_ids[yr], npi)
                calc = recompute_from_raw_cms_rows(raw_rows)
                total_addons_excluded += calc["addon_excluded_rows"]

                has_primary = calc["primary_kept_rows"] > 0
                db_row = db_yearly.get(yr)

                if not has_primary and db_row is None:
                    continue
                if has_primary and db_row is None:
                    mismatches.append(f"Year {yr}: raw CMS has primary rows but DB missing yearly row")
                    continue
                if not has_primary and db_row is not None:
                    mismatches.append(f"Year {yr}: DB has yearly row but raw CMS API has 0 primary rows")
                    continue

                for fld in (
                    "lumbar_decomp", "lumbar_fusion", "lumbar_total",
                    "cervical_decomp", "cervical_fusion", "cervical_acdf", "cervical_cdr", "cervical_total",
                ):
                    if db_row[fld] != calc[fld]:
                        mismatches.append(f"Year {yr} {fld}: DB={db_row[fld]} vs raw={calc[fld]}")

                for rfld in ("lumbar_ratio", "lumbar_decomp_pct", "cervical_ratio", "cervical_decomp_pct"):
                    db_val = f"{Decimal(str(db_row[rfld])):.2f}" if (db_row[rfld] is not None and "ratio" in rfld) else (
                        f"{Decimal(str(db_row[rfld])):.1f}" if db_row[rfld] is not None else None
                    )
                    if db_val != calc[rfld]:
                        mismatches.append(f"Year {yr} {rfld}: DB={db_val} vs raw={calc[rfld]}")

                # Suppression flags: a count CMS did not publish is NULL with its flag set
                for fld in ("lumbar_decomp", "lumbar_fusion", "cervical_decomp", "cervical_fusion", "cervical_acdf", "cervical_cdr"):
                    flag = f"{fld}_suppressed"
                    if bool(db_row[flag]) != (calc[fld] is None):
                        mismatches.append(f"Year {yr} {flag}: DB={db_row[flag]} vs raw={calc[fld] is None}")
                for region, a, b in (("lumbar", "lumbar_decomp", "lumbar_fusion"), ("cervical", "cervical_decomp", "cervical_fusion")):
                    exp_flag = calc[a] is None or calc[b] is None
                    if bool(db_row[f"{region}_has_suppressed"]) != exp_flag:
                        mismatches.append(f"Year {yr} {region}_has_suppressed: DB={db_row[f'{region}_has_suppressed']} vs raw={exp_flag}")

                years_with_rows.append(yr)
                n_ld += calc["lumbar_decomp"] is not None
                n_lf += calc["lumbar_fusion"] is not None
                n_cd += calc["cervical_decomp"] is not None
                n_cf += calc["cervical_fusion"] is not None
                lumbar_both_years += (calc["lumbar_decomp"] is not None and calc["lumbar_fusion"] is not None)
                cervical_both_years += (calc["cervical_decomp"] is not None and calc["cervical_fusion"] is not None)

                if calc["lumbar_decomp"] is not None:
                    pooled_ld += calc["lumbar_decomp"]
                    pooled_ld_any = True
                if calc["lumbar_fusion"] is not None:
                    pooled_lf += calc["lumbar_fusion"]
                    pooled_lf_any = True
                if calc["cervical_decomp"] is not None:
                    pooled_cd += calc["cervical_decomp"]
                    pooled_cd_any = True
                if calc["cervical_fusion"] is not None:
                    pooled_cf += calc["cervical_fusion"]
                    pooled_cf_any = True
                if calc["cervical_acdf"] is not None:
                    pooled_ca += calc["cervical_acdf"]
                    pooled_ca_any = True
                if calc["cervical_cdr"] is not None:
                    pooled_ccdr += calc["cervical_cdr"]
                    pooled_ccdr_any = True

                year_checks.append({
                    "year": yr,
                    "raw_rows_total": calc["raw_row_count"],
                    "primary_kept_rows": calc["primary_kept_rows"],
                    "addon_excluded_rows": calc["addon_excluded_rows"],
                    "addon_codes_seen": calc["addon_codes_seen"],
                    "lumbar_decomp": calc["lumbar_decomp"],
                    "lumbar_fusion": calc["lumbar_fusion"],
                    "lumbar_ratio": calc["lumbar_ratio"],
                    "cervical_decomp": calc["cervical_decomp"],
                    "cervical_fusion": calc["cervical_fusion"],
                    "cervical_acdf": calc["cervical_acdf"],
                    "cervical_cdr": calc["cervical_cdr"],
                    "cervical_ratio": calc["cervical_ratio"],
                })

            # Compare multi-year pooled summary
            ms = profile["multiyear_summary"]
            exp_ld = pooled_ld if pooled_ld_any else None
            exp_lf = pooled_lf if pooled_lf_any else None
            exp_cd = pooled_cd if pooled_cd_any else None
            exp_cf = pooled_cf if pooled_cf_any else None
            exp_ca = pooled_ca if pooled_ca_any else None
            exp_ccdr = pooled_ccdr if pooled_ccdr_any else None

            if ms["lumbar"]["decompression_only"] != exp_ld:
                mismatches.append(f"Multiyear lumbar_decomp: DB={ms['lumbar']['decompression_only']} vs raw={exp_ld}")
            if ms["lumbar"]["fusion"] != exp_lf:
                mismatches.append(f"Multiyear lumbar_fusion: DB={ms['lumbar']['fusion']} vs raw={exp_lf}")
            if ms["cervical"]["decompression_only"] != exp_cd:
                mismatches.append(f"Multiyear cervical_decomp: DB={ms['cervical']['decompression_only']} vs raw={exp_cd}")
            if ms["cervical"]["fusion"] != exp_cf:
                mismatches.append(f"Multiyear cervical_fusion: DB={ms['cervical']['fusion']} vs raw={exp_cf}")
            if ms["cervical"]["acdf_22551"] != exp_ca:
                mismatches.append(f"Multiyear cervical_acdf: DB={ms['cervical']['acdf_22551']} vs raw={exp_ca}")
            if ms["cervical"]["cervical_cdr_22856"] != exp_ccdr:
                mismatches.append(f"Multiyear cervical_cdr: DB={ms['cervical']['cervical_cdr_22856']} vs raw={exp_ccdr}")

            exp_l_ratio = round_ratio(exp_ld, exp_lf)
            db_l_ratio = Decimal(str(ms["lumbar"]["decomp_to_fusion_ratio"])).quantize(Decimal("0.01")) if ms["lumbar"]["decomp_to_fusion_ratio"] is not None else None
            if db_l_ratio != exp_l_ratio:
                mismatches.append(f"Multiyear lumbar_ratio: DB={db_l_ratio} vs raw={exp_l_ratio}")

            exp_c_ratio = round_ratio(exp_cd, exp_cf)
            db_c_ratio = Decimal(str(ms["cervical"]["decomp_to_fusion_ratio"])).quantize(Decimal("0.01")) if ms["cervical"]["decomp_to_fusion_ratio"] is not None else None
            if db_c_ratio != exp_c_ratio:
                mismatches.append(f"Multiyear cervical_ratio: DB={db_c_ratio} vs raw={exp_c_ratio}")

            # Pooled percentages, years reported, years with both counts, and the coverage flag
            span = (max(years_with_rows) - min(years_with_rows) + 1) if years_with_rows else 0
            for region, exp_d, exp_f, nd, nf, both in (
                ("lumbar", exp_ld, exp_lf, n_ld, n_lf, lumbar_both_years),
                ("cervical", exp_cd, exp_cf, n_cd, n_cf, cervical_both_years),
            ):
                got = ms[region]
                exp_pct = round_pct(exp_d, exp_f)
                db_pct = Decimal(str(got["decomp_pct"])).quantize(Decimal("0.1")) if got["decomp_pct"] is not None else None
                if db_pct != exp_pct:
                    mismatches.append(f"Multiyear {region}_decomp_pct: DB={db_pct} vs raw={exp_pct}")
                for key, exp_val in (
                    ("decomp_years_reported", nd),
                    ("fusion_years_reported", nf),
                    ("years_both_reported", both),
                    ("decompression_suppressed", exp_d is None),
                    ("fusion_suppressed", exp_f is None),
                    ("has_suppressed_years", both < span),
                ):
                    if got[key] != exp_val:
                        mismatches.append(f"Multiyear {region} {key}: DB={got[key]} vs raw={exp_val}")

            if mismatches:
                report["all_passed"] = False

            report["spot_checks"].append({
                "category": category,
                "npi": npi,
                "full_name": profile["surgeon"]["full_name"],
                "cms_specialty": profile["surgeon"]["cms_specialty"],
                "city": profile["surgeon"]["city"],
                "state_code": profile["surgeon"]["state_code"],
                "zip5": profile["surgeon"]["zip5"],
                "phone": profile["surgeon"]["phone"],
                "address_source": profile["surgeon"]["address_source"],
                "total_addons_excluded_across_years": total_addons_excluded,
                "multiyear_lumbar": ms["lumbar"],
                "multiyear_cervical": ms["cervical"],
                "year_checks": year_checks,
                "passed": len(mismatches) == 0,
                "mismatches": mismatches,
            })

    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify loaded database against live CMS API rows.")
    parser.add_argument("--database-url", default=os.environ.get("DATABASE_URL"))
    parser.add_argument("--years", default=None, help="Optional comma-separated years to verify.")
    parser.add_argument("--out", type=Path, default=None, help="Optional JSON output path.")
    args = parser.parse_args()
    if not args.database_url:
        print("ERROR: --database-url or DATABASE_URL is required.", file=sys.stderr)
        return 2

    years = [int(y.strip()) for y in args.years.split(",") if y.strip()] if args.years else None
    conn = psycopg2.connect(args.database_url)
    try:
        report = verify_database(conn, years=years)
    finally:
        conn.close()

    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(report, indent=2, default=str), encoding="utf-8")

    passed_cnt = sum(1 for sc in report["spot_checks"] if sc["passed"])
    print(
        f"Spot-check verification: {'PASSED' if report['all_passed'] else 'FAILED'} "
        f"({passed_cnt}/{len(report['spot_checks'])} surgeons exact match against live CMS API)",
        flush=True,
    )
    for problem in report.get("search_problems", []):
        print(f"  Search check failed: {problem}", flush=True)
    return 0 if report["all_passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
