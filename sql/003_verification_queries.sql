-- ============================================================================
-- GlobalSpineEvidence.org - Milestone 1 Standalone SQL Verification Queries
-- ============================================================================
-- Run these queries in Supabase SQL Editor or psql to verify:
--   1. Data integrity & strict CMS filter compliance
--   2. Tab 1: Surgeon name autocomplete + full profile breakdown
--   3. Tab 2: Motion-preserving surgeons by ZIP5 + radius (Lumbar & Cervical)
--   4. Tab 3: Highest-volume surgeons by all 5 specific procedures
-- ============================================================================

-- 1A. Core population counts and filter integrity assertions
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
     WHERE (lumbar_decomp IS NULL OR lumbar_fusion IS NULL) AND lumbar_ratio IS NOT NULL) AS bad_lumbar_ratios,
    (SELECT COUNT(*) FROM public.surgeon_yearly_metrics
     WHERE (cervical_decomp IS NULL OR cervical_fusion IS NULL) AND cervical_ratio IS NOT NULL) AS bad_cervical_ratios,
    (SELECT COUNT(*) FROM public.surgeons WHERE latitude IS NOT NULL AND longitude IS NOT NULL) AS geocoded_surgeons,
    (SELECT COUNT(*) FROM public.surgeons WHERE address_source = 'dac_ndf') AS dac_matched_surgeons;

-- 1B. Yearly coverage summary
SELECT
    data_year,
    COUNT(DISTINCT npi) AS active_surgeons,
    SUM(COALESCE(lumbar_decomp, 0)) AS lumbar_decomp_reported,
    SUM(COALESCE(lumbar_fusion, 0)) AS lumbar_fusion_reported,
    SUM(COALESCE(cervical_decomp, 0)) AS cervical_decomp_reported,
    SUM(COALESCE(cervical_fusion, 0)) AS cervical_fusion_reported,
    SUM(COALESCE(cervical_acdf, 0)) AS acdf_22551_reported,
    SUM(COALESCE(cervical_cdr, 0)) AS cervical_cdr_22856_reported
FROM public.surgeon_yearly_metrics
GROUP BY data_year
ORDER BY data_year DESC;

-- 1C. Coverage of the pooled ratios: surgeons whose two counts were not both published in
--     every year of their span (first to last year with any reported spine procedure)
SELECT
    COUNT(*) FILTER (WHERE lumbar_ratio IS NOT NULL) AS lumbar_with_ratio,
    COUNT(*) FILTER (WHERE lumbar_ratio IS NOT NULL AND lumbar_has_suppressed_years) AS lumbar_ratio_with_unreported_years,
    COUNT(*) FILTER (WHERE lumbar_ratio IS NOT NULL AND lumbar_years_both_reported = 0) AS lumbar_ratio_no_shared_year,
    COUNT(*) FILTER (WHERE cervical_ratio IS NOT NULL) AS cervical_with_ratio,
    COUNT(*) FILTER (WHERE cervical_ratio IS NOT NULL AND cervical_has_suppressed_years) AS cervical_ratio_with_unreported_years,
    COUNT(*) FILTER (WHERE cervical_ratio IS NOT NULL AND cervical_years_both_reported = 0) AS cervical_ratio_no_shared_year
FROM public.surgeon_multiyear_metrics;

-- 2. Tab 1: Surgeon Name Autocomplete (sample search)
SELECT * FROM public.search_surgeons_autocomplete('Smith', 10);

-- 3A. Tab 2: Motion-Preserving Lumbar Surgeons within 50 miles of Cincinnati, OH (45202)
SELECT
    npi, full_name, cms_specialty, city, state_code, zip5, phone,
    distance_miles, multiyear_ratio, decomp_pct,
    decomp_volume, fusion_volume, total_volume,
    decomp_years_reported, fusion_years_reported, years_both_reported, has_suppressed_years,
    total_matching_count
FROM public.search_motion_preserving_surgeons('45202', 50, 'lumbar', NULL, 15, 15, 0);

-- 3B. Tab 2: Motion-Preserving Cervical Surgeons within 100 miles of New York, NY (10001)
SELECT
    npi, full_name, cms_specialty, city, state_code, zip5, phone,
    distance_miles, multiyear_ratio, decomp_pct,
    decomp_volume, fusion_volume, total_volume, cervical_cdr_volume,
    decomp_years_reported, fusion_years_reported, years_both_reported, has_suppressed_years,
    total_matching_count
FROM public.search_motion_preserving_surgeons('10001', 100, 'cervical', NULL, 15, 15, 0);

-- 4A. Tab 3: Highest-Volume Lumbar Decompression Without Fusion within 50 miles of 45202
SELECT
    npi, full_name, cms_specialty, city, state_code, zip5, phone,
    distance_miles, procedure_volume, overall_ratio, overall_decomp_pct,
    overall_decomp_years_reported, overall_fusion_years_reported, overall_years_both_reported, overall_has_suppressed_years,
    total_matching_count
FROM public.search_highest_volume_by_procedure('45202', 50, 'lumbar_decomp', 10, 0);

-- 4B. Tab 3: Highest-Volume Posterior Cervical Foraminotomy / Decompression within 100 miles of 10001
SELECT
    npi, full_name, cms_specialty, city, state_code, zip5, phone,
    distance_miles, procedure_volume, overall_ratio, overall_decomp_pct,
    overall_decomp_years_reported, overall_fusion_years_reported, overall_years_both_reported, overall_has_suppressed_years,
    total_matching_count
FROM public.search_highest_volume_by_procedure('10001', 100, 'cervical_decomp', 10, 0);

-- 4C. Tab 3: Highest-Volume Cervical Disc Replacement (22856) within 300 miles of 10001
SELECT
    npi, full_name, cms_specialty, city, state_code, zip5, phone,
    distance_miles, procedure_volume, overall_ratio, overall_decomp_pct,
    overall_decomp_years_reported, overall_fusion_years_reported, overall_years_both_reported, overall_has_suppressed_years,
    total_matching_count
FROM public.search_highest_volume_by_procedure('10001', 300, 'cervical_cdr', 10, 0);

-- 4D. Tab 3: Highest-Volume ACDF Neck Fusion (22551) within 50 miles of 45202
SELECT
    npi, full_name, cms_specialty, city, state_code, zip5, phone,
    distance_miles, procedure_volume, overall_ratio, overall_decomp_pct,
    overall_decomp_years_reported, overall_fusion_years_reported, overall_years_both_reported, overall_has_suppressed_years,
    total_matching_count
FROM public.search_highest_volume_by_procedure('45202', 50, 'acdf', 10, 0);

-- 4E. Tab 3: Highest-Volume Lumbar Spinal Fusion within 50 miles of 45202
SELECT
    npi, full_name, cms_specialty, city, state_code, zip5, phone,
    distance_miles, procedure_volume, overall_ratio, overall_decomp_pct,
    overall_decomp_years_reported, overall_fusion_years_reported, overall_years_both_reported, overall_has_suppressed_years,
    total_matching_count
FROM public.search_highest_volume_by_procedure('45202', 50, 'lumbar_fusion', 10, 0);

-- 5. Entries whose Medicare file and clinician file name different professional degrees.
--    No degree is displayed for them (credentials is empty) until they are reviewed.
SELECT
    npi, full_name, medicare_credentials, clinician_file_credentials, cms_specialty, primary_specialty
FROM public.surgeons
WHERE credentials_conflict
ORDER BY npi;
