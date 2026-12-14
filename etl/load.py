"""PostgreSQL COPY bulk loader with staging tables, comparison summary, and atomic publish."""

from __future__ import annotations

import csv
import io
import json
from pathlib import Path
from typing import Any

import pandas as pd
import psycopg2
import psycopg2.extras

from etl.config import ETL_ADVISORY_LOCK_ID


def _pg_array_literal(items: Any) -> str:
    """Serialize a Python list of strings as a PostgreSQL TEXT[] literal for CSV COPY."""
    if not items or (not isinstance(items, (list, tuple))):
        return "{}"
    escaped: list[str] = []
    for item in items:
        s = str(item).replace("\\", "\\\\").replace('"', '\\"')
        escaped.append(f'"{s}"')
    return "{" + ",".join(escaped) + "}"


def _format_cell(val: Any, is_array: bool = False, is_int: bool = False) -> str:
    if is_array:
        return _pg_array_literal(val)
    if val is None or (isinstance(val, float) and pd.isna(val)) or pd.isna(val):
        return ""
    if isinstance(val, bool):
        return "true" if val else "false"
    if is_int:
        return str(int(val))
    return str(val)


def copy_dataframe(
    cur: psycopg2.extensions.cursor,
    table: str,
    df: pd.DataFrame,
    columns: list[str],
    array_cols: set[str] | None = None,
    int_cols: set[str] | None = None,
) -> int:
    """Bulk load a pandas DataFrame into PostgreSQL via COPY FROM STDIN (FORMAT CSV, NULL '')."""
    array_cols = array_cols or set()
    int_cols = int_cols or set()
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")

    records = df[columns].to_dict("records")
    for rec in records:
        writer.writerow([
            _format_cell(rec[c], is_array=(c in array_cols), is_int=(c in int_cols))
            for c in columns
        ])

    buf.seek(0)
    col_sql = ", ".join(columns)
    copy_sql = f"COPY {table} ({col_sql}) FROM STDIN WITH (FORMAT CSV, NULL '')"
    cur.copy_expert(copy_sql, buf)
    return len(records)


def apply_sql_migrations(conn: psycopg2.extensions.connection, sql_dir: Path) -> list[str]:
    """Apply schema and view/function SQL scripts in lexical order."""
    applied: list[str] = []
    for fname in ("001_schema.sql", "002_views_and_functions.sql"):
        path = sql_dir / fname
        sql_text = path.read_text(encoding="utf-8")
        with conn.cursor() as cur:
            cur.execute(sql_text)
        applied.append(fname)
    conn.commit()
    return applied


def load_to_staging_and_optionally_publish(
    conn: psycopg2.extensions.connection,
    tables: dict[str, pd.DataFrame],
    years_included: list[int],
    source_metadata: dict[str, Any],
    audit_counts: dict[str, Any],
    publish: bool = True,
    notes: str | None = None,
    allow_year_change: bool = False,
) -> dict[str, Any]:
    """Load all normalized DataFrames into etl_staging.* via COPY, compute comparison, and optionally publish.

    The staging tables hold one run at a time. Staging takes the same advisory lock as
    publishing, marks any earlier run still waiting in `staged` as `superseded` and records
    the new run as the owner of the staging tables, all in one transaction, so an earlier
    run can never be published with this run's rows.
    """
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO public.etl_runs (status, years_included, source_metadata, audit_counts, notes)
            VALUES ('running', %s, %s::jsonb, %s::jsonb, %s)
            RETURNING run_id::text
            """,
            (years_included, json.dumps(source_metadata), json.dumps(audit_counts), notes),
        )
        run_id = cur.fetchone()[0]
    conn.commit()

    try:
        with conn.cursor() as cur:
            cur.execute("SELECT pg_advisory_xact_lock(%s)", (ETL_ADVISORY_LOCK_ID,))
            cur.execute(
                """
                UPDATE public.etl_runs
                SET status = 'superseded',
                    notes = concat_ws(' | ', notes, 'staging tables replaced by run ' || %s)
                WHERE status = 'staged' AND run_id <> %s::uuid
                """,
                (run_id, run_id),
            )
            cur.execute(
                """
                TRUNCATE TABLE
                    etl_staging.surgeon_multiyear_metrics,
                    etl_staging.surgeon_yearly_metrics,
                    etl_staging.surgeon_cpt_yearly,
                    etl_staging.surgeons,
                    etl_staging.zip_centroids
                """
            )

            z_cnt = copy_dataframe(
                cur,
                "etl_staging.zip_centroids",
                tables["zip_centroids"],
                ["zip5", "latitude", "longitude", "city", "state_code", "source"],
            )

            s_cnt = copy_dataframe(
                cur,
                "etl_staging.surgeons",
                tables["surgeons"],
                [
                    "npi", "entity_type_code", "first_name", "middle_name", "last_name",
                    "name_suffix", "credentials", "medicare_credentials", "clinician_file_credentials",
                    "credentials_conflict", "full_name", "search_name", "gender",
                    "cms_specialty", "primary_specialty", "secondary_specialties",
                    "medical_school", "graduation_year", "facility_name",
                    "address_line_1", "address_line_2", "city", "state_code", "zip5",
                    "phone", "phone_digits", "latitude", "longitude", "address_source",
                    "dac_location_count", "first_data_year", "last_data_year", "active_years_count",
                ],
                array_cols={"secondary_specialties"},
                int_cols={"graduation_year", "dac_location_count", "first_data_year", "last_data_year", "active_years_count"},
            )

            cpt_cnt = copy_dataframe(
                cur,
                "etl_staging.surgeon_cpt_yearly",
                tables["surgeon_cpt_yearly"],
                ["npi", "data_year", "hcpcs_cd", "cpt_group", "tot_benes", "tot_srvcs", "tot_bene_day_srvcs"],
                int_cols={"data_year", "tot_benes", "tot_bene_day_srvcs"},
            )

            yr_cnt = copy_dataframe(
                cur,
                "etl_staging.surgeon_yearly_metrics",
                tables["surgeon_yearly_metrics"],
                [
                    "npi", "data_year",
                    "lumbar_decomp", "lumbar_decomp_suppressed",
                    "lumbar_fusion", "lumbar_fusion_suppressed",
                    "lumbar_total", "lumbar_has_suppressed", "lumbar_ratio", "lumbar_decomp_pct",
                    "cervical_decomp", "cervical_decomp_suppressed",
                    "cervical_fusion", "cervical_fusion_suppressed",
                    "cervical_acdf", "cervical_acdf_suppressed",
                    "cervical_cdr", "cervical_cdr_suppressed",
                    "cervical_total", "cervical_has_suppressed", "cervical_ratio", "cervical_decomp_pct",
                ],
                int_cols={
                    "data_year", "lumbar_decomp", "lumbar_fusion", "lumbar_total",
                    "cervical_decomp", "cervical_fusion", "cervical_acdf", "cervical_cdr", "cervical_total",
                },
            )

            my_cnt = copy_dataframe(
                cur,
                "etl_staging.surgeon_multiyear_metrics",
                tables["surgeon_multiyear_metrics"],
                [
                    "npi", "years_min", "years_max", "years_active",
                    "lumbar_decomp_total", "lumbar_decomp_suppressed", "lumbar_decomp_years_reported",
                    "lumbar_fusion_total", "lumbar_fusion_suppressed", "lumbar_fusion_years_reported",
                    "lumbar_total", "lumbar_has_suppressed_years", "lumbar_ratio", "lumbar_decomp_pct",
                    "cervical_decomp_total", "cervical_decomp_suppressed", "cervical_decomp_years_reported",
                    "cervical_fusion_total", "cervical_fusion_suppressed", "cervical_fusion_years_reported",
                    "cervical_acdf_total", "cervical_acdf_suppressed",
                    "cervical_cdr_total", "cervical_cdr_suppressed",
                    "cervical_total", "cervical_has_suppressed_years", "cervical_ratio", "cervical_decomp_pct",
                    "combined_spine_total",
                    "lumbar_years_both_reported", "cervical_years_both_reported",
                ],
                int_cols={
                    "years_min", "years_max", "years_active",
                    "lumbar_decomp_total", "lumbar_decomp_years_reported",
                    "lumbar_fusion_total", "lumbar_fusion_years_reported", "lumbar_total",
                    "cervical_decomp_total", "cervical_decomp_years_reported",
                    "cervical_fusion_total", "cervical_fusion_years_reported",
                    "cervical_acdf_total", "cervical_cdr_total", "cervical_total",
                    "combined_spine_total",
                    "lumbar_years_both_reported", "cervical_years_both_reported",
                },
            )

            cur.execute(
                """
                INSERT INTO etl_staging.staging_state (id, run_id, staged_at)
                VALUES (1, %s::uuid, NOW())
                ON CONFLICT (id) DO UPDATE SET run_id = EXCLUDED.run_id, staged_at = EXCLUDED.staged_at
                """,
                (run_id,),
            )

            cur.execute("SELECT public.compute_staging_comparison()")
            comparison = cur.fetchone()[0]

            cur.execute(
                """
                UPDATE public.etl_runs
                SET status = 'staged',
                    completed_at = NOW(),
                    comparison_summary = %s::jsonb
                WHERE run_id = %s::uuid
                """,
                (json.dumps(comparison), run_id),
            )

            final_status = "staged"
            if publish:
                cur.execute("SELECT public.publish_etl_run(%s::uuid, %s)", (run_id, allow_year_change))
                comparison = cur.fetchone()[0]
                final_status = "published"

            # Refresh planner statistics on published tables
            if publish:
                cur.execute("ANALYZE public.zip_centroids")
                cur.execute("ANALYZE public.surgeons")
                cur.execute("ANALYZE public.surgeon_cpt_yearly")
                cur.execute("ANALYZE public.surgeon_yearly_metrics")
                cur.execute("ANALYZE public.surgeon_multiyear_metrics")

        conn.commit()
        return {
            "run_id": run_id,
            "status": final_status,
            "copied_rows": {
                "zip_centroids": z_cnt,
                "surgeons": s_cnt,
                "surgeon_cpt_yearly": cpt_cnt,
                "surgeon_yearly_metrics": yr_cnt,
                "surgeon_multiyear_metrics": my_cnt,
            },
            "comparison_summary": comparison,
        }

    except Exception as exc:
        conn.rollback()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE public.etl_runs SET status = 'failed', completed_at = NOW(), notes = %s WHERE run_id = %s::uuid",
                    (str(exc)[:1000], run_id),
                )
            conn.commit()
        except Exception:
            conn.rollback()
        raise


def publish_existing_run(
    conn: psycopg2.extensions.connection,
    run_id: str,
    allow_year_change: bool = False,
) -> dict[str, Any]:
    """Publish a previously staged ETL run atomically (refused unless it still owns the staging tables)."""
    with conn.cursor() as cur:
        cur.execute("SELECT public.publish_etl_run(%s::uuid, %s)", (run_id, allow_year_change))
        summary = cur.fetchone()[0]
        cur.execute("ANALYZE public.surgeons")
        cur.execute("ANALYZE public.surgeon_yearly_metrics")
        cur.execute("ANALYZE public.surgeon_multiyear_metrics")
    conn.commit()
    return {"run_id": run_id, "status": "published", "comparison_summary": summary}
