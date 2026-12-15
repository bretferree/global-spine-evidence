"""Unit tests for GlobalSpineEvidence.org ETL filtering, CPT grouping, and <11 suppression rules."""

from __future__ import annotations

import unittest
from decimal import Decimal

import pandas as pd

from etl.config import EXCLUDED_ADDON_CPTS, PRIMARY_INDEX_CPTS
from etl.transform import (
    build_all_tables,
    filter_prov_svc_dataframe_chunk,
    normalize_credentials,
    normalize_phone,
    normalize_zip5,
    round_pct,
    round_ratio,
)


class TestEtlLogic(unittest.TestCase):
    def test_cpt_lists_are_exact_and_disjoint(self):
        expected_primary = {
            "63047", "63030", "63005", "63017",
            "22633", "22630", "22612", "22558",
            "63020", "63045", "63001", "63015",
            "22856",
            "22551", "22554", "22600",
        }
        expected_addons = {"63048", "63035", "22634", "22632", "22614", "22840", "22842", "22853"}
        self.assertEqual(PRIMARY_INDEX_CPTS, expected_primary)
        self.assertEqual(EXCLUDED_ADDON_CPTS, expected_addons)
        self.assertTrue(PRIMARY_INDEX_CPTS.isdisjoint(EXCLUDED_ADDON_CPTS))

    def test_normalization_helpers(self):
        self.assertEqual(normalize_zip5("45202"), "45202")
        self.assertEqual(normalize_zip5("200322652"), "20032")
        self.assertEqual(normalize_zip5("1001"), "01001")
        self.assertEqual(normalize_zip5("10012345"), "01001")
        self.assertIsNone(normalize_zip5("00000"))
        self.assertEqual(normalize_phone("7714446200"), ("(771) 444-6200", "7714446200"))
        self.assertEqual(normalize_phone("1-513-555-0199"), ("(513) 555-0199", "5135550199"))
        self.assertEqual(normalize_phone("invalid"), (None, None))
        self.assertEqual(normalize_credentials("M.D."), "MD")
        self.assertEqual(normalize_credentials("D.O."), "DO")
        from etl.transform import normalize_name_suffix, split_embedded_suffix
        self.assertEqual(normalize_name_suffix("JR."), "Jr.")
        self.assertEqual(normalize_name_suffix("III"), "III")
        self.assertEqual(split_embedded_suffix("Edwards, Ii", None), ("Edwards", "II"))
        self.assertEqual(split_embedded_suffix("Gorman, Jr.", "Jr."), ("Gorman", "Jr."))

    def test_chunk_filter_enforces_entity_specialty_pos_addons_and_suppression(self):
        raw = pd.DataFrame([
            # Valid primary lumbar decomp (kept)
            {"Rndrng_NPI": "1111111111", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "Place_Of_Srvc": "F", "HCPCS_Cd": "63047", "Tot_Benes": "40", "Tot_Srvcs": "42", "Tot_Bene_Day_Srvcs": "42"},
            # Type-2 Organization NPI (must be excluded)
            {"Rndrng_NPI": "2222222222", "Rndrng_Prvdr_Ent_Cd": "O", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "Place_Of_Srvc": "F", "HCPCS_Cd": "63047", "Tot_Benes": "50", "Tot_Srvcs": "50", "Tot_Bene_Day_Srvcs": "50"},
            # Excluded specialty (must be excluded)
            {"Rndrng_NPI": "3333333333", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_Type": "Physician Assistant", "Place_Of_Srvc": "F", "HCPCS_Cd": "63047", "Tot_Benes": "20", "Tot_Srvcs": "20", "Tot_Bene_Day_Srvcs": "20"},
            # Office place of service (must be excluded)
            {"Rndrng_NPI": "4444444444", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_Type": "Neurosurgery", "Place_Of_Srvc": "O", "HCPCS_Cd": "63047", "Tot_Benes": "20", "Tot_Srvcs": "20", "Tot_Bene_Day_Srvcs": "20"},
            # Multilevel add-on code 63048 (must be excluded and counted)
            {"Rndrng_NPI": "1111111111", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "Place_Of_Srvc": "F", "HCPCS_Cd": "63048", "Tot_Benes": "30", "Tot_Srvcs": "35", "Tot_Bene_Day_Srvcs": "35"},
            # Multilevel add-on code 22853 (must be excluded and counted)
            {"Rndrng_NPI": "1111111111", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "Place_Of_Srvc": "F", "HCPCS_Cd": "22853", "Tot_Benes": "15", "Tot_Srvcs": "18", "Tot_Bene_Day_Srvcs": "18"},
            # Under-11 beneficiary row (must be dropped)
            {"Rndrng_NPI": "5555555555", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_Type": "Neurosurgery", "Place_Of_Srvc": "F", "HCPCS_Cd": "22551", "Tot_Benes": "10", "Tot_Srvcs": "10", "Tot_Bene_Day_Srvcs": "10"},
        ])
        kept, stats = filter_prov_svc_dataframe_chunk(raw)
        self.assertEqual(len(kept), 1)
        self.assertEqual(kept.iloc[0]["Rndrng_NPI"], "1111111111")
        self.assertEqual(stats["addon_excluded_rows"], 2)
        self.assertEqual(stats["suppressed_dropped_rows"], 1)

    def test_suppression_nulls_pooled_ratios_and_acdf_vs_cervical_fusion(self):
        prov = pd.DataFrame([
            # Surgeon A, 2023: lumbar_decomp=60 (63047=45, 63030=15), lumbar_fusion suppressed (NULL) -> yearly ratio NULL
            {"data_year": 2023, "Rndrng_NPI": "1000000001", "Rndrng_Prvdr_Last_Org_Name": "Adams", "Rndrng_Prvdr_First_Name": "Jane", "Rndrng_Prvdr_MI": "A", "Rndrng_Prvdr_Crdntls": "M.D.", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_St1": "100 Main St", "Rndrng_Prvdr_St2": "", "Rndrng_Prvdr_City": "Cincinnati", "Rndrng_Prvdr_State_Abrvtn": "OH", "Rndrng_Prvdr_Zip5": "45202", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "HCPCS_Cd": "63047", "Place_Of_Srvc": "F", "Tot_Benes": "44", "Tot_Srvcs": "45", "Tot_Bene_Day_Srvcs": "45"},
            {"data_year": 2023, "Rndrng_NPI": "1000000001", "Rndrng_Prvdr_Last_Org_Name": "Adams", "Rndrng_Prvdr_First_Name": "Jane", "Rndrng_Prvdr_MI": "A", "Rndrng_Prvdr_Crdntls": "M.D.", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_St1": "100 Main St", "Rndrng_Prvdr_St2": "", "Rndrng_Prvdr_City": "Cincinnati", "Rndrng_Prvdr_State_Abrvtn": "OH", "Rndrng_Prvdr_Zip5": "45202", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "HCPCS_Cd": "63030", "Place_Of_Srvc": "F", "Tot_Benes": "15", "Tot_Srvcs": "15", "Tot_Bene_Day_Srvcs": "15"},
            # Surgeon A, 2024: lumbar_decomp=40, lumbar_fusion=20 -> yearly ratio 2.00; pooled=(60+40)/20 = 5.00
            {"data_year": 2024, "Rndrng_NPI": "1000000001", "Rndrng_Prvdr_Last_Org_Name": "Adams", "Rndrng_Prvdr_First_Name": "Jane", "Rndrng_Prvdr_MI": "A", "Rndrng_Prvdr_Crdntls": "M.D.", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_St1": "100 Main St", "Rndrng_Prvdr_St2": "", "Rndrng_Prvdr_City": "Cincinnati", "Rndrng_Prvdr_State_Abrvtn": "OH", "Rndrng_Prvdr_Zip5": "45202", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "HCPCS_Cd": "63047", "Place_Of_Srvc": "F", "Tot_Benes": "39", "Tot_Srvcs": "40", "Tot_Bene_Day_Srvcs": "40"},
            {"data_year": 2024, "Rndrng_NPI": "1000000001", "Rndrng_Prvdr_Last_Org_Name": "Adams", "Rndrng_Prvdr_First_Name": "Jane", "Rndrng_Prvdr_MI": "A", "Rndrng_Prvdr_Crdntls": "M.D.", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_St1": "100 Main St", "Rndrng_Prvdr_St2": "", "Rndrng_Prvdr_City": "Cincinnati", "Rndrng_Prvdr_State_Abrvtn": "OH", "Rndrng_Prvdr_Zip5": "45202", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "HCPCS_Cd": "22612", "Place_Of_Srvc": "F", "Tot_Benes": "20", "Tot_Srvcs": "20", "Tot_Bene_Day_Srvcs": "20"},
            # Surgeon A, 2024 Cervical: ACDF 22551=25, posterior cervical fusion 22600=15 -> cervical_fusion=40, cervical_acdf=25; CDR 22856=12 separate
            {"data_year": 2024, "Rndrng_NPI": "1000000001", "Rndrng_Prvdr_Last_Org_Name": "Adams", "Rndrng_Prvdr_First_Name": "Jane", "Rndrng_Prvdr_MI": "A", "Rndrng_Prvdr_Crdntls": "M.D.", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_St1": "100 Main St", "Rndrng_Prvdr_St2": "", "Rndrng_Prvdr_City": "Cincinnati", "Rndrng_Prvdr_State_Abrvtn": "OH", "Rndrng_Prvdr_Zip5": "45202", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "HCPCS_Cd": "22551", "Place_Of_Srvc": "F", "Tot_Benes": "25", "Tot_Srvcs": "25", "Tot_Bene_Day_Srvcs": "25"},
            {"data_year": 2024, "Rndrng_NPI": "1000000001", "Rndrng_Prvdr_Last_Org_Name": "Adams", "Rndrng_Prvdr_First_Name": "Jane", "Rndrng_Prvdr_MI": "A", "Rndrng_Prvdr_Crdntls": "M.D.", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_St1": "100 Main St", "Rndrng_Prvdr_St2": "", "Rndrng_Prvdr_City": "Cincinnati", "Rndrng_Prvdr_State_Abrvtn": "OH", "Rndrng_Prvdr_Zip5": "45202", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "HCPCS_Cd": "22600", "Place_Of_Srvc": "F", "Tot_Benes": "15", "Tot_Srvcs": "15", "Tot_Bene_Day_Srvcs": "15"},
            {"data_year": 2024, "Rndrng_NPI": "1000000001", "Rndrng_Prvdr_Last_Org_Name": "Adams", "Rndrng_Prvdr_First_Name": "Jane", "Rndrng_Prvdr_MI": "A", "Rndrng_Prvdr_Crdntls": "M.D.", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_St1": "100 Main St", "Rndrng_Prvdr_St2": "", "Rndrng_Prvdr_City": "Cincinnati", "Rndrng_Prvdr_State_Abrvtn": "OH", "Rndrng_Prvdr_Zip5": "45202", "Rndrng_Prvdr_Type": "Orthopedic Surgery", "HCPCS_Cd": "22856", "Place_Of_Srvc": "F", "Tot_Benes": "12", "Tot_Srvcs": "12", "Tot_Bene_Day_Srvcs": "12"},
        ])
        dac = pd.DataFrame([
            {
                "NPI": "1000000001", "Provider Last Name": "ADAMS", "Provider First Name": "JANE",
                "Provider Middle Name": "A", "suff": "", "gndr": "F", "Cred": "MD",
                "Med_sch": "UNIVERSITY OF CINCINNATI", "Grd_yr": "2001",
                "pri_spec": "ORTHOPEDIC SURGERY", "sec_spec_1": "SPINE SURGERY", "sec_spec_2": "", "sec_spec_3": "", "sec_spec_4": "",
                "Facility Name": "MIDWEST SPINE INSTITUTE", "adr_ln_1": "200 VINE ST", "adr_ln_2": "STE 400",
                "ln_2_sprs": "N", "City/Town": "CINCINNATI", "State": "OH", "ZIP Code": "452021234",
                "Telephone Number": "5135550101",
            }
        ])
        zips = pd.DataFrame([
            {"zip5": "45202", "latitude": 39.1031, "longitude": -84.5120, "city": "Cincinnati", "state_code": "OH", "source": "census_zcta_2025"}
        ])

        tables = build_all_tables(prov, dac, zips)
        yr = tables["surgeon_yearly_metrics"]
        y2023 = yr[yr["data_year"] == 2023].iloc[0]
        self.assertEqual(y2023["lumbar_decomp"], 60)
        self.assertTrue(pd.isna(y2023["lumbar_fusion"]))
        self.assertTrue(bool(y2023["lumbar_fusion_suppressed"]))
        self.assertTrue(pd.isna(y2023["lumbar_ratio"]))

        y2024 = yr[yr["data_year"] == 2024].iloc[0]
        self.assertEqual(y2024["lumbar_ratio"], "2.00")
        self.assertEqual(y2024["cervical_fusion"], 40)
        self.assertEqual(y2024["cervical_acdf"], 25)
        self.assertEqual(y2024["cervical_cdr"], 12)
        self.assertEqual(y2024["cervical_total"], 40)  # CDR tracked separately from decomp + fusion
        self.assertTrue(bool(y2024["cervical_decomp_suppressed"]))
        self.assertTrue(pd.isna(y2024["cervical_ratio"]))

        my = tables["surgeon_multiyear_metrics"].iloc[0]
        self.assertEqual(my["lumbar_decomp_total"], 100)
        self.assertEqual(my["lumbar_fusion_total"], 20)
        self.assertEqual(my["lumbar_total"], 120)
        self.assertEqual(my["lumbar_ratio"], "5.00")
        self.assertEqual(my["lumbar_decomp_pct"], "83.3")
        self.assertTrue(bool(my["lumbar_has_suppressed_years"]))
        self.assertEqual(my["cervical_acdf_total"], 25)
        self.assertEqual(my["cervical_cdr_total"], 12)

        surg = tables["surgeons"].iloc[0]
        self.assertEqual(surg["address_source"], "dac_ndf")
        self.assertEqual(surg["phone"], "(513) 555-0101")
        self.assertAlmostEqual(surg["latitude"], 39.1031)
        self.assertEqual(surg["secondary_specialties"], ["Spine Surgery"])

    def test_copy_cell_formatting_nulls_and_arrays(self):
        from etl.load import _format_cell

        self.assertEqual(_format_cell(None), "")
        self.assertEqual(_format_cell(float("nan")), "")
        self.assertEqual(_format_cell(pd.NA), "")
        self.assertEqual(_format_cell(True), "true")
        self.assertEqual(_format_cell(False), "false")
        self.assertEqual(_format_cell(42.0, is_int=True), "42")
        self.assertEqual(_format_cell(["Spine Surgery", 'Hand "Micro"'], is_array=True), '{"Spine Surgery","Hand \\"Micro\\""}')


    def _row(self, npi, year, cpt, n, zip5="45202", state="OH", st1="100 Main St", city="Cincinnati"):
        return {
            "data_year": year, "Rndrng_NPI": npi, "Rndrng_Prvdr_Last_Org_Name": "Baker", "Rndrng_Prvdr_First_Name": "Lee",
            "Rndrng_Prvdr_MI": "", "Rndrng_Prvdr_Crdntls": "M.D.", "Rndrng_Prvdr_Ent_Cd": "I", "Rndrng_Prvdr_St1": st1,
            "Rndrng_Prvdr_St2": "", "Rndrng_Prvdr_City": city, "Rndrng_Prvdr_State_Abrvtn": state,
            "Rndrng_Prvdr_Zip5": zip5, "Rndrng_Prvdr_Type": "Neurosurgery", "HCPCS_Cd": cpt, "Place_Of_Srvc": "F",
            "Tot_Benes": str(n), "Tot_Srvcs": str(n), "Tot_Bene_Day_Srvcs": str(n),
        }

    def _zips(self):
        return pd.DataFrame([
            {"zip5": "45202", "latitude": 39.1031, "longitude": -84.5120, "city": "Cincinnati", "state_code": "OH", "source": "census_zcta_2025"},
            {"zip5": "02115", "latitude": 42.3429, "longitude": -71.0995, "city": "Boston", "state_code": "MA", "source": "census_zcta_2025"},
        ])

    def test_coverage_counts_missing_years_inside_the_span(self):
        # Both lumbar counts reported in 2019, 2020 and 2023 only: 2021 and 2022 have no row at all
        rows = []
        for yr in (2019, 2020, 2023):
            rows.append(self._row("1000000002", yr, "63047", 30))
            rows.append(self._row("1000000002", yr, "22612", 12))
        tables = build_all_tables(pd.DataFrame(rows), pd.DataFrame(), self._zips())
        my = tables["surgeon_multiyear_metrics"].iloc[0]
        self.assertEqual((my["years_min"], my["years_max"]), (2019, 2023))
        self.assertEqual(my["lumbar_years_both_reported"], 3)
        self.assertTrue(bool(my["lumbar_has_suppressed_years"]))
        self.assertEqual(my["lumbar_ratio"], "2.50")
        self.assertEqual(my["cervical_years_both_reported"], 0)
        self.assertTrue(bool(my["cervical_has_suppressed_years"]))

        # Every year in the span reported for both counts: no suppressed years
        full = []
        for yr in (2022, 2023, 2024):
            full.append(self._row("1000000003", yr, "63047", 30))
            full.append(self._row("1000000003", yr, "22612", 12))
        my2 = build_all_tables(pd.DataFrame(full), pd.DataFrame(), self._zips())["surgeon_multiyear_metrics"].iloc[0]
        self.assertEqual(my2["lumbar_years_both_reported"], 3)
        self.assertFalse(bool(my2["lumbar_has_suppressed_years"]))

    def test_duplicate_source_keys_are_refused(self):
        from etl.transform import assert_unique_source_keys

        dup = pd.DataFrame([self._row("1000000004", 2024, "63047", 20), self._row("1000000004", 2024, "63047", 20)])
        with self.assertRaises(ValueError):
            assert_unique_source_keys(dup, 2024)
        with self.assertRaises(AssertionError):
            build_all_tables(dup, pd.DataFrame(), self._zips())
        assert_unique_source_keys(dup.iloc[[0]], 2024)  # a single row passes

    def test_address_zip_and_coordinates_come_from_one_record(self):
        prov = pd.DataFrame([self._row("1000000005", 2024, "63047", 40, zip5="02115", state="MA", st1="1 Longwood Ave", city="Boston")])
        dac_unmapped = {
            "NPI": "1000000005", "Provider Last Name": "BAKER", "Provider First Name": "LEE", "Provider Middle Name": "",
            "suff": "", "gndr": "M", "Cred": "MD", "Med_sch": "", "Grd_yr": "", "pri_spec": "NEUROSURGERY",
            "sec_spec_1": "", "sec_spec_2": "", "sec_spec_3": "", "sec_spec_4": "", "Facility Name": "NORTH CLINIC",
            "adr_ln_1": "9 TUNDRA RD", "adr_ln_2": "", "ln_2_sprs": "N", "City/Town": "NOME", "State": "AK",
            "ZIP Code": "99762", "Telephone Number": "9075550100",
        }
        # The clinician file's only location has a ZIP with no centroid: the whole CMS address is used
        surg = build_all_tables(prov, pd.DataFrame([dac_unmapped]), self._zips())["surgeons"].iloc[0]
        self.assertEqual(surg["address_source"], "cms_prov_svc")
        self.assertEqual((surg["state_code"], surg["zip5"], surg["address_line_1"]), ("MA", "02115", "1 Longwood Ave"))
        self.assertAlmostEqual(surg["latitude"], 42.3429)
        self.assertIsNone(surg["phone"])

        # A second clinician-file location with a mapped ZIP is preferred, and used whole
        dac_mapped = dict(dac_unmapped, **{"adr_ln_1": "200 VINE ST", "City/Town": "CINCINNATI", "State": "OH",
                                           "ZIP Code": "45202", "Telephone Number": "5135550101"})
        surg2 = build_all_tables(prov, pd.DataFrame([dac_unmapped, dac_mapped]), self._zips())["surgeons"].iloc[0]
        self.assertEqual(surg2["address_source"], "dac_ndf")
        self.assertEqual((surg2["state_code"], surg2["zip5"], surg2["address_line_1"]), ("OH", "45202", "200 Vine St"))
        self.assertAlmostEqual(surg2["latitude"], 39.1031)

        # Neither ZIP has a centroid: the clinician-file address stays, with no coordinates
        prov_unmapped = pd.DataFrame([self._row("1000000005", 2024, "63047", 40, zip5="99999", state="AK")])
        surg3 = build_all_tables(prov_unmapped, pd.DataFrame([dac_unmapped]), self._zips())["surgeons"].iloc[0]
        self.assertEqual((surg3["address_source"], surg3["zip5"], surg3["state_code"]), ("dac_ndf", "99762", "AK"))
        self.assertTrue(pd.isna(surg3["latitude"]))

    def test_caches_are_reused_only_for_the_same_source_version(self):
        import json
        import tempfile
        from pathlib import Path
        from unittest import mock

        from etl import transform
        from etl.discover import CmsYearRelease

        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "clinicians.csv"
            calls = []

            def fake_download(url, path):
                calls.append(url)
                path.write_text(f"from {url}", encoding="utf-8")
                return path

            with mock.patch.object(transform, "download_file", side_effect=fake_download):
                ident = {"url": "https://example.org/a.csv", "modified": "2026-10-30"}
                self.assertEqual(transform.cached_download(ident["url"], dest, ident)[1], "downloaded")
                self.assertEqual(transform.cached_download(ident["url"], dest, ident)[1], "reused")
                newer = dict(ident, modified="2027-01-15")
                self.assertEqual(transform.cached_download(ident["url"], dest, newer)[1], "downloaded")
                moved = {"url": "https://example.org/b.csv", "modified": "2027-01-15"}
                self.assertEqual(transform.cached_download(moved["url"], dest, moved)[1], "downloaded")
                no_marker = {"url": "https://example.org/b.csv", "last_modified": None, "etag": None}
                self.assertEqual(transform.cached_download(no_marker["url"], dest, no_marker)[1], "downloaded")
            self.assertEqual(len(calls), 4)

            # A filtered yearly extract made from one URL and catalog date is not reused for another
            sidecar = Path(tmp) / "stats_2024.json"
            sidecar.write_text(json.dumps({"csv_url": "https://example.org/2024.csv", "modified": "2026-05-01"}), encoding="utf-8")
            same = CmsYearRelease(2024, "t", "https://example.org/2024.csv", None, "2026-05-01")
            other_url = CmsYearRelease(2024, "t", "https://example.org/2024-v2.csv", None, "2026-05-01")
            other_date = CmsYearRelease(2024, "t", "https://example.org/2024.csv", None, "2026-08-01")
            self.assertIsNotNone(transform._cached_extract_matches(sidecar, same))
            self.assertIsNone(transform._cached_extract_matches(sidecar, other_url))
            self.assertIsNone(transform._cached_extract_matches(sidecar, other_date))

    def test_failed_stream_restarts_the_year_with_fresh_counters(self):
        from unittest import mock

        from etl import transform
        from etl.discover import CmsYearRelease

        good_rows = pd.DataFrame([self._row("1000000006", 2024, "63047", 25)]).drop(columns=["data_year"])
        good_stats = {k: 1 for k in transform._FUNNEL_KEYS}
        attempts = []

        def flaky(url, chunksize):
            attempts.append(url)
            if len(attempts) == 1:
                raise RuntimeError("curl exited with code 18")
            return good_rows.copy(), dict(good_stats)

        release = CmsYearRelease(2024, "t", "https://example.org/2024.csv", None, "2026-05-01")
        with mock.patch.object(transform, "_stream_filtered_rows", side_effect=flaky), \
                mock.patch.object(transform.time, "sleep"):
            df, stats = transform.extract_cms_year(release, filtered_csv_path=None)
        self.assertEqual(len(attempts), 2)
        self.assertEqual(len(df), 1)
        self.assertEqual(stats["primary_kept_rows"], 1)
        self.assertEqual(stats["source_mode"], "streamed_http")


    def test_downloads_wait_and_retry_when_cms_is_busy(self):
        import tempfile
        from pathlib import Path
        from unittest import mock

        from etl import transform
        from etl.config import DOWNLOAD_RETRY_MAX_SECONDS

        cmd = transform.download_command("https://example.org/f.csv", Path("f.csv.part"))
        self.assertIn("--retry", cmd)
        self.assertGreaterEqual(int(cmd[cmd.index("--retry") + 1]), 10)
        # About half an hour in all, and no fixed delay: a fixed delay turns off curl's doubling waits
        self.assertEqual(int(cmd[cmd.index("--retry-max-time") + 1]), DOWNLOAD_RETRY_MAX_SECONDS)
        self.assertGreaterEqual(DOWNLOAD_RETRY_MAX_SECONDS, 25 * 60)
        self.assertNotIn("--retry-delay", cmd)
        self.assertIn("-f", cmd[1])  # an HTTP error is a failure (and 429 or 503 a retry), never a saved error page

        with tempfile.TemporaryDirectory() as tmpdir:
            dest = Path(tmpdir) / "sub" / "f.csv"
            calls = []

            def fake_run(args, check):
                calls.append(args)
                Path(args[args.index("-o") + 1]).write_text("a,b\n", encoding="utf-8")

            with mock.patch.object(transform.subprocess, "run", side_effect=fake_run):
                self.assertEqual(transform.download_file("https://example.org/f.csv", dest), dest)
            self.assertEqual(len(calls), 1)
            self.assertEqual(calls[0], transform.download_command("https://example.org/f.csv", Path(str(dest) + ".part")))
            self.assertTrue(dest.exists())
            self.assertFalse(Path(str(dest) + ".part").exists())

    def test_conflicting_degrees_are_kept_and_not_displayed(self):
        from etl.transform import credential_degrees, resolve_credentials

        self.assertEqual(credential_degrees("M D"), frozenset({"MD"}))
        self.assertEqual(credential_degrees("MD/PHD"), frozenset({"MD"}))
        self.assertEqual(credential_degrees("PA-C"), frozenset({"PA"}))
        self.assertEqual(credential_degrees("MB, BCH"), frozenset({"MD"}))
        self.assertEqual(credential_degrees("DR"), frozenset())
        # "MD PA" and "DO, FACOS, PA" name a professional association, not a physician assistant
        self.assertEqual(credential_degrees("MD PA"), frozenset({"MD"}))
        self.assertEqual(credential_degrees("DO, FACOS, PA"), frozenset({"DO"}))
        self.assertEqual(credential_degrees("PA"), frozenset({"PA"}))
        self.assertEqual(resolve_credentials(["MD PA"], ["MD"]), ("MD", "MD PA", "MD", False))
        # Same degree written two ways: shown, no flag
        self.assertEqual(resolve_credentials(["M.D."], ["MD"]), ("MD", "MD", "MD", False))
        self.assertEqual(resolve_credentials(["PA-C"], ["PA"]), ("PA", "PA-C", "PA", False))
        # Different degrees: both kept, none shown, flagged
        self.assertEqual(resolve_credentials(["MD", "MD"], ["PA"]), (None, "MD", "PA", True))
        self.assertEqual(resolve_credentials(["DO"], ["MD"]), (None, "DO", "MD", True))
        # Only one source: that one is shown
        self.assertEqual(resolve_credentials(["DO"], []), ("DO", "DO", None, False))

        prov = pd.DataFrame([self._row("1000000007", 2023, "63047", 20), self._row("1000000007", 2019, "63047", 15)])
        dac = {
            "NPI": "1000000007", "Provider Last Name": "BAKER", "Provider First Name": "LEE", "Provider Middle Name": "",
            "suff": "", "gndr": "M", "Cred": "PA", "Med_sch": "", "Grd_yr": "", "pri_spec": "PHYSICIAN ASSISTANT",
            "sec_spec_1": "", "sec_spec_2": "", "sec_spec_3": "", "sec_spec_4": "", "Facility Name": "",
            "adr_ln_1": "200 VINE ST", "adr_ln_2": "", "ln_2_sprs": "N", "City/Town": "CINCINNATI", "State": "OH",
            "ZIP Code": "45202", "Telephone Number": "5135550101",
        }
        surg = build_all_tables(prov, pd.DataFrame([dac]), self._zips())["surgeons"].iloc[0]
        self.assertIsNone(surg["credentials"])
        self.assertEqual(surg["full_name"], "Lee Baker")
        self.assertEqual((surg["medicare_credentials"], surg["clinician_file_credentials"]), ("MD", "PA"))
        self.assertTrue(bool(surg["credentials_conflict"]))

    def test_cached_extract_missing_rows_is_read_again(self):
        import json
        import tempfile
        from pathlib import Path
        from unittest import mock

        from etl import transform
        from etl.discover import CmsYearRelease

        release = CmsYearRelease(2024, "t", "https://example.org/2024.csv", None, "2026-05-01")
        rows = [self._row("1000000008", 2024, "63047", 25), self._row("1000000009", 2024, "63047", 30)]
        full = pd.DataFrame(rows).drop(columns=["data_year"])
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp) / "filtered_prov_svc_2024.csv"
            sidecar = Path(tmp) / "stats_2024.json"
            sidecar.write_text(json.dumps({
                "csv_url": release.csv_url, "modified": release.modified,
                "primary_kept_rows": 2, "unique_npis": 2,
            }), encoding="utf-8")
            full.to_csv(cache, index=False)
            streamed = []

            def fake_stream(url, chunksize):
                streamed.append(url)
                return full.copy(), {k: 1 for k in transform._FUNNEL_KEYS}

            with mock.patch.object(transform, "_stream_filtered_rows", side_effect=fake_stream):
                _, stats = transform.extract_cms_year(release, filtered_csv_path=cache)
                self.assertEqual(stats["source_mode"], "cached_filtered")
                self.assertEqual(streamed, [])
                # One complete row lost from the cached file: the year is read from the source again
                full.iloc[:1].to_csv(cache, index=False)
                df, stats = transform.extract_cms_year(release, filtered_csv_path=cache)
            self.assertEqual(stats["source_mode"], "streamed_http")
            self.assertEqual(len(streamed), 1)
            self.assertEqual(len(df), 2)

    def test_tab2_check_uses_exact_counts(self):
        from etl.spot_check import tab2_rule_problems

        def row(npi, d, f, dist):
            return {"npi": npi, "decomp_volume": d, "fusion_volume": f, "total_volume": d + f,
                    "multiyear_ratio": Decimal(d) / Decimal(f), "distance_miles": Decimal(str(dist))}

        # 604 / 201 is shown as 3.00 but is above 3.0, so it qualifies
        self.assertEqual(tab2_rule_problems([row("a", 700, 100, 4.0), row("b", 604, 201, 2.0)], Decimal("3.0"), 50.0), [])
        # 603 / 201 is exactly 3.0 and does not
        self.assertEqual(len(tab2_rule_problems([row("c", 603, 201, 2.0)], Decimal("3.0"), 50.0)), 1)
        # Equal ratios run nearer first
        self.assertEqual(tab2_rule_problems([row("d", 40, 10, 3.0), row("e", 80, 20, 7.5)], Decimal("3.0"), 50.0), [])
        self.assertEqual(len(tab2_rule_problems([row("e", 80, 20, 7.5), row("d", 40, 10, 3.0)], Decimal("3.0"), 50.0)), 1)
        # An empty result is allowed
        self.assertEqual(tab2_rule_problems([], Decimal("3.0"), 50.0), [])

if __name__ == "__main__":
    unittest.main()
