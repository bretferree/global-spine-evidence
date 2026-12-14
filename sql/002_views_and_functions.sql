-- ============================================================================
-- GlobalSpineEvidence.org - Views, Search RPC Functions & Atomic Publish
-- ============================================================================
-- Provides production SQL functions callable directly via Supabase RPC
-- (supabase.rpc(...)) or standard PostgreSQL queries for all 3 Search Tabs:
--   - Tab 1: search_surgeons_autocomplete(), get_surgeon_profile()
--   - Tab 2: search_motion_preserving_surgeons()
--   - Tab 3: search_highest_volume_by_procedure()
-- Plus:
--   - v_surgeon_directory: flat joined view of surgeons + multiyear metrics
--   - compute_staging_comparison(): pre-publish comparison summary for /admin
--   - publish_etl_run(): atomic swap from etl_staging.* to public.*, refused for a run
--     that no longer owns the staging tables or would drop a live year
-- ============================================================================

-- ============================================================================
-- Convenience Flat Directory View (Read-Only)
-- ============================================================================
CREATE OR REPLACE VIEW public.v_surgeon_directory
WITH (security_invoker = true) AS
SELECT
    s.npi,
    s.entity_type_code,
    s.first_name,
    s.middle_name,
    s.last_name,
    s.name_suffix,
    s.credentials,
    s.full_name,
    s.cms_specialty,
    s.primary_specialty,
    s.secondary_specialties,
    s.facility_name,
    s.address_line_1,
    s.address_line_2,
    s.city,
    s.state_code,
    s.zip5,
    s.phone,
    s.phone_digits,
    s.latitude,
    s.longitude,
    s.address_source,
    m.years_min,
    m.years_max,
    m.years_active,
    m.lumbar_decomp_total,
    m.lumbar_decomp_suppressed,
    m.lumbar_fusion_total,
    m.lumbar_fusion_suppressed,
    m.lumbar_total,
    m.lumbar_has_suppressed_years,
    m.lumbar_ratio,
    m.lumbar_decomp_pct,
    m.cervical_decomp_total,
    m.cervical_decomp_suppressed,
    m.cervical_fusion_total,
    m.cervical_fusion_suppressed,
    m.cervical_acdf_total,
    m.cervical_acdf_suppressed,
    m.cervical_cdr_total,
    m.cervical_cdr_suppressed,
    m.cervical_total,
    m.cervical_has_suppressed_years,
    m.cervical_ratio,
    m.cervical_decomp_pct,
    m.combined_spine_total,
    m.lumbar_decomp_years_reported,
    m.lumbar_fusion_years_reported,
    m.lumbar_years_both_reported,
    m.cervical_decomp_years_reported,
    m.cervical_fusion_years_reported,
    m.cervical_years_both_reported
FROM public.surgeons s
JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi;

-- ============================================================================
-- Helper: Haversine Great-Circle Distance in Statute Miles
-- ============================================================================
CREATE OR REPLACE FUNCTION public.haversine_miles(
    lat1 DOUBLE PRECISION,
    lng1 DOUBLE PRECISION,
    lat2 DOUBLE PRECISION,
    lng2 DOUBLE PRECISION
)
RETURNS DOUBLE PRECISION
LANGUAGE sql
IMMUTABLE
STRICT
PARALLEL SAFE
SET search_path = public, extensions
AS $$
    SELECT 3958.7613 * 2.0 * ASIN(
        SQRT(
            LEAST(
                1.0::DOUBLE PRECISION,
                POWER(SIN(RADIANS(lat2 - lat1) / 2.0), 2) +
                COS(RADIANS(lat1)) * COS(RADIANS(lat2)) *
                POWER(SIN(RADIANS(lng2 - lng1) / 2.0), 2)
            )
        )
    );
$$;

-- ============================================================================
-- TAB 1A: Fast Surgeon Name Autocomplete
-- ============================================================================
-- Supports partial first/last name, "Last, First", or name + city/state.
-- A leading "Dr" and trailing credentials or suffixes ("MD", "DO", "Jr") are ignored
-- when enough other words remain, so "Dr. Brian Su" and "John Smith, MD" also match.
-- Displays First/Last Name, City, State, and Specialty.
CREATE OR REPLACE FUNCTION public.search_surgeons_autocomplete(
    p_query TEXT,
    p_limit INT DEFAULT 15
)
RETURNS TABLE (
    npi                 VARCHAR(10),
    full_name           TEXT,
    first_name          TEXT,
    last_name           TEXT,
    credentials         TEXT,
    city                TEXT,
    state_code          VARCHAR(2),
    zip5                CHAR(5),
    cms_specialty       TEXT,
    primary_specialty   TEXT,
    lumbar_total        INT,
    lumbar_ratio        NUMERIC(10,2),
    cervical_total      INT,
    cervical_ratio      NUMERIC(10,2),
    match_rank          REAL
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
    v_clean TEXT;
    v_tokens TEXT[];
    v_lim INT;
BEGIN
    v_clean := trim(regexp_replace(lower(COALESCE(p_query, '')), '[^a-z0-9\s\-]+', ' ', 'g'));
    v_clean := regexp_replace(v_clean, '\s+', ' ', 'g');
    v_lim := LEAST(GREATEST(COALESCE(p_limit, 15), 1), 50);

    IF length(v_clean) < 2 THEN
        RETURN;
    END IF;

    v_tokens := string_to_array(v_clean, ' ');

    -- "Dr" in front of at least one other word is a title, not a name
    IF cardinality(v_tokens) >= 2 AND v_tokens[1] IN ('dr', 'doctor') THEN
        v_tokens := v_tokens[2:cardinality(v_tokens)];
    END IF;
    -- Trailing credentials and suffixes are dropped only while two name words remain,
    -- so a surname such as "Do" in "Anh Do" is kept
    WHILE cardinality(v_tokens) >= 3
          AND v_tokens[cardinality(v_tokens)] IN ('md', 'do', 'phd', 'mdphd', 'facs', 'faans', 'faaos', 'facos', 'frcsc', 'frcs', 'msc', 'ms', 'mba', 'mph', 'mha', 'jr', 'sr', 'ii', 'iii', 'iv') LOOP
        v_tokens := v_tokens[1:cardinality(v_tokens) - 1];
    END LOOP;
    v_clean := array_to_string(v_tokens, ' ');
    IF length(v_clean) < 2 THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        s.npi,
        s.full_name,
        s.first_name,
        s.last_name,
        s.credentials,
        s.city,
        s.state_code,
        s.zip5,
        s.cms_specialty,
        COALESCE(s.primary_specialty, s.cms_specialty) AS primary_specialty,
        m.lumbar_total,
        m.lumbar_ratio,
        m.cervical_total,
        m.cervical_ratio,
        (
            CASE
                WHEN lower(s.last_name) = v_clean THEN 4.0
                WHEN lower(s.last_name) LIKE v_clean || '%' THEN 3.0
                WHEN lower(s.first_name || ' ' || s.last_name) LIKE v_clean || '%' THEN 2.8
                WHEN lower(s.last_name || ' ' || s.first_name) LIKE v_clean || '%' THEN 2.6
                ELSE 0.0
            END
            + similarity(s.search_name, v_clean)
        )::REAL AS match_rank
    FROM public.surgeons s
    JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
    WHERE
        -- All typed tokens must appear in search_name, OR strong trigram match for minor typos
        (
            (SELECT bool_and(s.search_name LIKE '%' || tok || '%') FROM unnest(v_tokens) AS tok)
            OR s.search_name % v_clean
            OR lower(s.last_name) % v_clean
        )
    ORDER BY
        match_rank DESC,
        m.combined_spine_total DESC,
        s.last_name ASC,
        s.first_name ASC
    LIMIT v_lim;
END;
$$;

-- ============================================================================
-- TAB 1B: Full Surgeon Profile (Multi-Year Combined Summary + Year-by-Year)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_surgeon_profile(p_npi TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
    v_npi TEXT := trim(COALESCE(p_npi, ''));
    v_result JSONB;
BEGIN
    SELECT jsonb_build_object(
        'surgeon', jsonb_build_object(
            'npi', s.npi,
            'entity_type_code', s.entity_type_code,
            'first_name', s.first_name,
            'middle_name', s.middle_name,
            'last_name', s.last_name,
            'name_suffix', s.name_suffix,
            'credentials', s.credentials,
            'medicare_credentials', s.medicare_credentials,
            'clinician_file_credentials', s.clinician_file_credentials,
            'credentials_conflict', s.credentials_conflict,
            'full_name', s.full_name,
            'cms_specialty', s.cms_specialty,
            'primary_specialty', COALESCE(s.primary_specialty, s.cms_specialty),
            'secondary_specialties', s.secondary_specialties,
            'medical_school', s.medical_school,
            'graduation_year', s.graduation_year,
            'facility_name', s.facility_name,
            'address_line_1', s.address_line_1,
            'address_line_2', s.address_line_2,
            'city', s.city,
            'state_code', s.state_code,
            'zip5', s.zip5,
            'phone', s.phone,
            'phone_digits', s.phone_digits,
            'latitude', s.latitude,
            'longitude', s.longitude,
            'address_source', s.address_source
        ),
        'multiyear_summary', jsonb_build_object(
            'years_min', m.years_min,
            'years_max', m.years_max,
            'years_active', m.years_active,
            'lumbar', jsonb_build_object(
                'total_primary_surgeries', m.lumbar_total,
                'decompression_only', m.lumbar_decomp_total,
                'decompression_suppressed', m.lumbar_decomp_suppressed,
                'fusion', m.lumbar_fusion_total,
                'fusion_suppressed', m.lumbar_fusion_suppressed,
                'decomp_to_fusion_ratio', m.lumbar_ratio,
                'decomp_pct', m.lumbar_decomp_pct,
                'has_suppressed_years', m.lumbar_has_suppressed_years,
                'decomp_years_reported', m.lumbar_decomp_years_reported,
                'fusion_years_reported', m.lumbar_fusion_years_reported,
                'years_both_reported', m.lumbar_years_both_reported
            ),
            'cervical', jsonb_build_object(
                'total_primary_surgeries', m.cervical_total,
                'decompression_only', m.cervical_decomp_total,
                'decompression_suppressed', m.cervical_decomp_suppressed,
                'fusion', m.cervical_fusion_total,
                'fusion_suppressed', m.cervical_fusion_suppressed,
                'acdf_22551', m.cervical_acdf_total,
                'acdf_suppressed', m.cervical_acdf_suppressed,
                'cervical_cdr_22856', m.cervical_cdr_total,
                'cervical_cdr_suppressed', m.cervical_cdr_suppressed,
                'decomp_to_fusion_ratio', m.cervical_ratio,
                'decomp_pct', m.cervical_decomp_pct,
                'has_suppressed_years', m.cervical_has_suppressed_years,
                'decomp_years_reported', m.cervical_decomp_years_reported,
                'fusion_years_reported', m.cervical_fusion_years_reported,
                'years_both_reported', m.cervical_years_both_reported
            )
        ),
        'yearly', COALESCE((
            SELECT jsonb_agg(
                jsonb_build_object(
                    'data_year', y.data_year,
                    'lumbar_total', y.lumbar_total,
                    'lumbar_decomp', y.lumbar_decomp,
                    'lumbar_decomp_suppressed', y.lumbar_decomp_suppressed,
                    'lumbar_fusion', y.lumbar_fusion,
                    'lumbar_fusion_suppressed', y.lumbar_fusion_suppressed,
                    'lumbar_ratio', y.lumbar_ratio,
                    'lumbar_decomp_pct', y.lumbar_decomp_pct,
                    'lumbar_has_suppressed', y.lumbar_has_suppressed,
                    'cervical_total', y.cervical_total,
                    'cervical_decomp', y.cervical_decomp,
                    'cervical_decomp_suppressed', y.cervical_decomp_suppressed,
                    'cervical_fusion', y.cervical_fusion,
                    'cervical_fusion_suppressed', y.cervical_fusion_suppressed,
                    'cervical_acdf', y.cervical_acdf,
                    'cervical_acdf_suppressed', y.cervical_acdf_suppressed,
                    'cervical_cdr', y.cervical_cdr,
                    'cervical_cdr_suppressed', y.cervical_cdr_suppressed,
                    'cervical_ratio', y.cervical_ratio,
                    'cervical_decomp_pct', y.cervical_decomp_pct,
                    'cervical_has_suppressed', y.cervical_has_suppressed
                )
                ORDER BY y.data_year DESC
            )
            FROM public.surgeon_yearly_metrics y
            WHERE y.npi = s.npi
        ), '[]'::jsonb),
        'cpt_breakdown', COALESCE((
            SELECT jsonb_agg(
                jsonb_build_object(
                    'data_year', c.data_year,
                    'hcpcs_cd', c.hcpcs_cd,
                    'cpt_group', c.cpt_group,
                    'tot_srvcs', c.tot_srvcs,
                    'tot_benes', c.tot_benes,
                    'tot_bene_day_srvcs', c.tot_bene_day_srvcs
                )
                ORDER BY c.data_year DESC, c.cpt_group ASC, c.hcpcs_cd ASC
            )
            FROM public.surgeon_cpt_yearly c
            WHERE c.npi = s.npi
        ), '[]'::jsonb)
    )
    INTO v_result
    FROM public.surgeons s
    JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
    WHERE s.npi = v_npi;

    RETURN v_result;
END;
$$;

-- ============================================================================
-- TAB 2: Find Motion-Preserving Surgeons Near Your ZIP Code
-- ============================================================================
-- Bounding-box pre-filter + exact Haversine radius check.
-- Thresholds (Technical Spec §4 Tab 2):
--   Lumbar:   multiyear_ratio > 3.0 AND lumbar_total >= 15
--   Cervical: multiyear_ratio > 1.5 AND cervical_total >= 15
-- Primary Sort: multiyear_ratio DESC, tie-breaker distance_miles ASC.
-- The threshold and the sort use the exact ratio of the pooled counts; the stored
-- two-decimal ratio is only what is shown, so 604 / 201 (3.005) still passes > 3.0.
-- Coverage columns show how many years each count was published and in how many
-- years both were, since the two pooled counts can cover different years.
DROP FUNCTION IF EXISTS public.search_motion_preserving_surgeons(TEXT, DOUBLE PRECISION, TEXT, NUMERIC, INT, INT, INT);
CREATE FUNCTION public.search_motion_preserving_surgeons(
    p_zip5          TEXT,
    p_radius_miles  DOUBLE PRECISION DEFAULT 50,
    p_region        TEXT DEFAULT 'lumbar',
    p_min_ratio     NUMERIC DEFAULT NULL,
    p_min_volume    INT DEFAULT 15,
    p_limit         INT DEFAULT 100,
    p_offset        INT DEFAULT 0
)
RETURNS TABLE (
    npi                     VARCHAR(10),
    full_name               TEXT,
    credentials             TEXT,
    cms_specialty           TEXT,
    primary_specialty       TEXT,
    facility_name           TEXT,
    address_line_1          TEXT,
    address_line_2          TEXT,
    city                    TEXT,
    state_code              VARCHAR(2),
    zip5                    CHAR(5),
    phone                   TEXT,
    distance_miles          NUMERIC(6,1),
    spine_region            TEXT,
    multiyear_ratio         NUMERIC(10,2),
    decomp_pct              NUMERIC(5,1),
    decomp_volume           INT,
    fusion_volume           INT,
    total_volume            INT,
    cervical_cdr_volume     INT,
    years_min               SMALLINT,
    years_max               SMALLINT,
    has_suppressed_years    BOOLEAN,
    decomp_years_reported   SMALLINT,
    fusion_years_reported   SMALLINT,
    years_both_reported     SMALLINT,
    total_matching_count    BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
    v_zip5          CHAR(5);
    v_region        TEXT := lower(trim(COALESCE(p_region, 'lumbar')));
    v_radius        DOUBLE PRECISION := LEAST(GREATEST(COALESCE(p_radius_miles, 50), 1), 500);
    v_min_ratio     NUMERIC;
    v_min_vol       INT := GREATEST(COALESCE(p_min_volume, 15), 1);
    v_lim           INT := LEAST(GREATEST(COALESCE(p_limit, 100), 1), 500);
    v_off           INT := GREATEST(COALESCE(p_offset, 0), 0);
    v_origin_lat    DOUBLE PRECISION;
    v_origin_lng    DOUBLE PRECISION;
    v_lat_delta     DOUBLE PRECISION;
    v_lng_delta     DOUBLE PRECISION;
    v_lng_wraps     BOOLEAN;
BEGIN
    IF v_region NOT IN ('lumbar', 'cervical') THEN
        RAISE EXCEPTION 'Invalid spine region: %. Must be lumbar or cervical.', v_region;
    END IF;

    v_zip5 := lpad(regexp_replace(COALESCE(p_zip5, ''), '[^0-9]', '', 'g'), 5, '0');
    IF length(v_zip5) <> 5 OR v_zip5 = '00000' THEN
        RETURN;
    END IF;

    SELECT z.latitude, z.longitude
    INTO v_origin_lat, v_origin_lng
    FROM public.zip_centroids z
    WHERE z.zip5 = v_zip5;

    IF v_origin_lat IS NULL THEN
        RETURN;
    END IF;

    v_min_ratio := COALESCE(
        p_min_ratio,
        CASE WHEN v_region = 'lumbar' THEN 3.0 ELSE 1.5 END
    );

    -- Conservative bounding box (1.02 safety margin) to leverage (latitude, longitude) B-tree index.
    -- When the box crosses the 180th meridian (western Aleutians) the longitude limit is dropped
    -- and the Haversine check alone decides.
    v_lat_delta := (v_radius / 68.7) * 1.02;
    v_lng_delta := (v_radius / (69.172 * GREATEST(COS(RADIANS(v_origin_lat)), 0.01))) * 1.02;
    v_lng_wraps := (v_origin_lng - v_lng_delta) < -180.0 OR (v_origin_lng + v_lng_delta) > 180.0;

    RETURN QUERY
    WITH candidates AS (
        SELECT
            s.npi,
            s.full_name,
            s.credentials,
            s.cms_specialty,
            COALESCE(s.primary_specialty, s.cms_specialty) AS primary_specialty,
            s.facility_name,
            s.address_line_1,
            s.address_line_2,
            s.city,
            s.state_code,
            s.zip5,
            s.phone,
            CASE
                WHEN s.zip5 = v_zip5 THEN 0.0::DOUBLE PRECISION
                ELSE public.haversine_miles(v_origin_lat, v_origin_lng, s.latitude, s.longitude)
            END AS raw_dist,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_total ELSE m.cervical_decomp_total END AS decomp_volume,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_fusion_total ELSE m.cervical_fusion_total END AS fusion_volume,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_total ELSE m.cervical_total END AS total_volume,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_ratio ELSE m.cervical_ratio END AS multiyear_ratio,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_pct ELSE m.cervical_decomp_pct END AS decomp_pct,
            m.cervical_cdr_total AS cervical_cdr_volume,
            m.years_min,
            m.years_max,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_has_suppressed_years ELSE m.cervical_has_suppressed_years END AS has_suppressed_years,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_years_reported ELSE m.cervical_decomp_years_reported END AS decomp_years_reported,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_fusion_years_reported ELSE m.cervical_fusion_years_reported END AS fusion_years_reported,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_years_both_reported ELSE m.cervical_years_both_reported END AS years_both_reported
        FROM public.surgeons s
        JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
        WHERE
            s.latitude IS NOT NULL
            AND s.longitude IS NOT NULL
            AND s.latitude BETWEEN (v_origin_lat - v_lat_delta) AND (v_origin_lat + v_lat_delta)
            AND (v_lng_wraps OR s.longitude BETWEEN (v_origin_lng - v_lng_delta) AND (v_origin_lng + v_lng_delta))
    ),
    qualified AS (
        SELECT
            c.*,
            (c.decomp_volume::NUMERIC / c.fusion_volume::NUMERIC) AS exact_ratio
        FROM candidates c
        WHERE c.decomp_volume IS NOT NULL
          AND c.fusion_volume IS NOT NULL
          AND c.fusion_volume > 0
          AND c.total_volume >= v_min_vol
          AND c.raw_dist <= v_radius
    )
    SELECT
        q.npi,
        q.full_name,
        q.credentials,
        q.cms_specialty,
        q.primary_specialty,
        q.facility_name,
        q.address_line_1,
        q.address_line_2,
        q.city,
        q.state_code,
        q.zip5,
        q.phone,
        ROUND(q.raw_dist::NUMERIC, 1) AS distance_miles,
        v_region AS spine_region,
        q.multiyear_ratio,
        q.decomp_pct,
        q.decomp_volume,
        q.fusion_volume,
        q.total_volume,
        q.cervical_cdr_volume,
        q.years_min,
        q.years_max,
        q.has_suppressed_years,
        q.decomp_years_reported,
        q.fusion_years_reported,
        q.years_both_reported,
        COUNT(*) OVER() AS total_matching_count
    FROM qualified q
    WHERE q.exact_ratio > v_min_ratio
    ORDER BY
        q.exact_ratio DESC,
        q.raw_dist ASC,
        q.total_volume DESC,
        q.npi ASC
    LIMIT v_lim OFFSET v_off;
END;
$$;

-- ============================================================================
-- TAB 3: Highest-Volume Surgeons by Specific Procedure
-- ============================================================================
-- Supported procedure keys (Technical Spec §4 Tab 3):
--   'lumbar_decomp'   : Lumbar Decompression Without Fusion (63047+63030+63005+63017)
--   'cervical_decomp' : Posterior Cervical Foraminotomy / Decompression (63020+63045+63001+63015)
--   'cervical_cdr'    : Cervical Disc Replacement (22856)
--   'acdf'            : ACDF Neck Fusion (22551)
--   'lumbar_fusion'   : Lumbar Spinal Fusion (22633+22630+22612+22558)
-- Sorted by procedure_volume DESC within radius, alongside overall Lumbar or
-- Cervical Decompression-to-Fusion Ratio and how fully that ratio's two counts
-- were published (years reported for each, and years with both).
DROP FUNCTION IF EXISTS public.search_highest_volume_by_procedure(TEXT, DOUBLE PRECISION, TEXT, INT, INT);
CREATE FUNCTION public.search_highest_volume_by_procedure(
    p_zip5          TEXT,
    p_radius_miles  DOUBLE PRECISION DEFAULT 50,
    p_procedure     TEXT DEFAULT 'lumbar_decomp',
    p_limit         INT DEFAULT 100,
    p_offset        INT DEFAULT 0
)
RETURNS TABLE (
    npi                             VARCHAR(10),
    full_name                       TEXT,
    credentials                     TEXT,
    cms_specialty                   TEXT,
    primary_specialty               TEXT,
    facility_name                   TEXT,
    address_line_1                  TEXT,
    address_line_2                  TEXT,
    city                            TEXT,
    state_code                      VARCHAR(2),
    zip5                            CHAR(5),
    phone                           TEXT,
    distance_miles                  NUMERIC(6,1),
    procedure_key                   TEXT,
    procedure_label                 TEXT,
    procedure_volume                INT,
    spine_region                    TEXT,
    overall_ratio                   NUMERIC(10,2),
    overall_decomp_pct              NUMERIC(5,1),
    overall_region_total            INT,
    overall_ratio_suppressed        BOOLEAN,
    overall_has_suppressed_years    BOOLEAN,
    overall_decomp_years_reported   SMALLINT,
    overall_fusion_years_reported   SMALLINT,
    overall_years_both_reported     SMALLINT,
    years_min                       SMALLINT,
    years_max                       SMALLINT,
    total_matching_count            BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
    v_zip5          CHAR(5);
    v_proc          TEXT := lower(trim(COALESCE(p_procedure, 'lumbar_decomp')));
    v_proc_label    TEXT;
    v_region        TEXT;
    v_radius        DOUBLE PRECISION := LEAST(GREATEST(COALESCE(p_radius_miles, 50), 1), 500);
    v_lim           INT := LEAST(GREATEST(COALESCE(p_limit, 100), 1), 500);
    v_off           INT := GREATEST(COALESCE(p_offset, 0), 0);
    v_origin_lat    DOUBLE PRECISION;
    v_origin_lng    DOUBLE PRECISION;
    v_lat_delta     DOUBLE PRECISION;
    v_lng_delta     DOUBLE PRECISION;
    v_lng_wraps     BOOLEAN;
BEGIN
    CASE v_proc
        WHEN 'lumbar_decomp' THEN
            v_proc_label := 'Lumbar Decompression Without Fusion (63047, 63030, 63005, 63017)';
            v_region := 'lumbar';
        WHEN 'cervical_decomp' THEN
            v_proc_label := 'Posterior Cervical Foraminotomy / Decompression (63020, 63045, 63001, 63015)';
            v_region := 'cervical';
        WHEN 'cervical_cdr' THEN
            v_proc_label := 'Cervical Disc Replacement (22856)';
            v_region := 'cervical';
        WHEN 'acdf' THEN
            v_proc_label := 'ACDF Neck Fusion (22551)';
            v_region := 'cervical';
        WHEN 'lumbar_fusion' THEN
            v_proc_label := 'Lumbar Spinal Fusion (22633, 22630, 22612, 22558)';
            v_region := 'lumbar';
        ELSE
            RAISE EXCEPTION 'Invalid procedure key: %. Expected one of lumbar_decomp, cervical_decomp, cervical_cdr, acdf, lumbar_fusion.', v_proc;
    END CASE;

    v_zip5 := lpad(regexp_replace(COALESCE(p_zip5, ''), '[^0-9]', '', 'g'), 5, '0');
    IF length(v_zip5) <> 5 OR v_zip5 = '00000' THEN
        RETURN;
    END IF;

    SELECT z.latitude, z.longitude
    INTO v_origin_lat, v_origin_lng
    FROM public.zip_centroids z
    WHERE z.zip5 = v_zip5;

    IF v_origin_lat IS NULL THEN
        RETURN;
    END IF;

    v_lat_delta := (v_radius / 68.7) * 1.02;
    v_lng_delta := (v_radius / (69.172 * GREATEST(COS(RADIANS(v_origin_lat)), 0.01))) * 1.02;
    v_lng_wraps := (v_origin_lng - v_lng_delta) < -180.0 OR (v_origin_lng + v_lng_delta) > 180.0;

    RETURN QUERY
    WITH candidates AS (
        SELECT
            s.npi,
            s.full_name,
            s.credentials,
            s.cms_specialty,
            COALESCE(s.primary_specialty, s.cms_specialty) AS primary_specialty,
            s.facility_name,
            s.address_line_1,
            s.address_line_2,
            s.city,
            s.state_code,
            s.zip5,
            s.phone,
            CASE
                WHEN s.zip5 = v_zip5 THEN 0.0::DOUBLE PRECISION
                ELSE public.haversine_miles(v_origin_lat, v_origin_lng, s.latitude, s.longitude)
            END AS raw_dist,
            CASE v_proc
                WHEN 'lumbar_decomp'   THEN m.lumbar_decomp_total
                WHEN 'cervical_decomp' THEN m.cervical_decomp_total
                WHEN 'cervical_cdr'    THEN m.cervical_cdr_total
                WHEN 'acdf'            THEN m.cervical_acdf_total
                WHEN 'lumbar_fusion'   THEN m.lumbar_fusion_total
            END AS proc_vol,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_ratio ELSE m.cervical_ratio END AS overall_ratio,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_pct ELSE m.cervical_decomp_pct END AS overall_decomp_pct,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_total ELSE m.cervical_total END AS overall_region_total,
            CASE
                WHEN v_region = 'lumbar' THEN (m.lumbar_ratio IS NULL)
                ELSE (m.cervical_ratio IS NULL)
            END AS overall_ratio_suppressed,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_has_suppressed_years ELSE m.cervical_has_suppressed_years END AS overall_has_suppressed_years,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_years_reported ELSE m.cervical_decomp_years_reported END AS overall_decomp_years_reported,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_fusion_years_reported ELSE m.cervical_fusion_years_reported END AS overall_fusion_years_reported,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_years_both_reported ELSE m.cervical_years_both_reported END AS overall_years_both_reported,
            m.years_min,
            m.years_max
        FROM public.surgeons s
        JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
        WHERE
            s.latitude IS NOT NULL
            AND s.longitude IS NOT NULL
            AND s.latitude BETWEEN (v_origin_lat - v_lat_delta) AND (v_origin_lat + v_lat_delta)
            AND (v_lng_wraps OR s.longitude BETWEEN (v_origin_lng - v_lng_delta) AND (v_origin_lng + v_lng_delta))
            AND (
                (v_proc = 'lumbar_decomp'   AND m.lumbar_decomp_total IS NOT NULL)
                OR (v_proc = 'cervical_decomp' AND m.cervical_decomp_total IS NOT NULL)
                OR (v_proc = 'cervical_cdr'    AND m.cervical_cdr_total IS NOT NULL)
                OR (v_proc = 'acdf'            AND m.cervical_acdf_total IS NOT NULL)
                OR (v_proc = 'lumbar_fusion'   AND m.lumbar_fusion_total IS NOT NULL)
            )
    ),
    within_radius AS (
        SELECT * FROM candidates WHERE raw_dist <= v_radius AND proc_vol IS NOT NULL
    )
    SELECT
        w.npi,
        w.full_name,
        w.credentials,
        w.cms_specialty,
        w.primary_specialty,
        w.facility_name,
        w.address_line_1,
        w.address_line_2,
        w.city,
        w.state_code,
        w.zip5,
        w.phone,
        ROUND(w.raw_dist::NUMERIC, 1) AS distance_miles,
        v_proc AS procedure_key,
        v_proc_label AS procedure_label,
        w.proc_vol AS procedure_volume,
        v_region AS spine_region,
        w.overall_ratio,
        w.overall_decomp_pct,
        w.overall_region_total,
        w.overall_ratio_suppressed,
        w.overall_has_suppressed_years,
        w.overall_decomp_years_reported,
        w.overall_fusion_years_reported,
        w.overall_years_both_reported,
        w.years_min,
        w.years_max,
        COUNT(*) OVER() AS total_matching_count
    FROM within_radius w
    ORDER BY
        w.proc_vol DESC,
        w.raw_dist ASC,
        w.npi ASC
    LIMIT v_lim OFFSET v_off;
END;
$$;

-- ============================================================================
-- Pre-Publish Comparison Summary & Atomic Publish Function (Admin / ETL)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.compute_staging_comparison()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, etl_staging, pg_temp
AS $$
DECLARE
    v_live_surgeons     BIGINT;
    v_staged_surgeons   BIGINT;
    v_added_npis        BIGINT;
    v_removed_npis      BIGINT;
    v_live_years        JSONB;
    v_staged_years      JSONB;
    v_live_totals       JSONB;
    v_staged_totals     JSONB;
BEGIN
    SELECT COUNT(*) INTO v_live_surgeons FROM public.surgeons;
    SELECT COUNT(*) INTO v_staged_surgeons FROM etl_staging.surgeons;

    SELECT COUNT(*) INTO v_added_npis
    FROM etl_staging.surgeons st
    LEFT JOIN public.surgeons pub ON pub.npi = st.npi
    WHERE pub.npi IS NULL;

    SELECT COUNT(*) INTO v_removed_npis
    FROM public.surgeons pub
    LEFT JOIN etl_staging.surgeons st ON st.npi = pub.npi
    WHERE st.npi IS NULL;

    SELECT COALESCE(jsonb_object_agg(data_year::TEXT, cnt), '{}'::jsonb)
    INTO v_live_years
    FROM (
        SELECT data_year, COUNT(DISTINCT npi) AS cnt
        FROM public.surgeon_yearly_metrics
        GROUP BY data_year
    ) t;

    SELECT COALESCE(jsonb_object_agg(data_year::TEXT, cnt), '{}'::jsonb)
    INTO v_staged_years
    FROM (
        SELECT data_year, COUNT(DISTINCT npi) AS cnt
        FROM etl_staging.surgeon_yearly_metrics
        GROUP BY data_year
    ) t;

    SELECT jsonb_build_object(
        'lumbar_decomp_total', COALESCE(SUM(lumbar_decomp_total), 0),
        'lumbar_fusion_total', COALESCE(SUM(lumbar_fusion_total), 0),
        'cervical_decomp_total', COALESCE(SUM(cervical_decomp_total), 0),
        'cervical_fusion_total', COALESCE(SUM(cervical_fusion_total), 0),
        'cervical_cdr_total', COALESCE(SUM(cervical_cdr_total), 0),
        'cervical_acdf_total', COALESCE(SUM(cervical_acdf_total), 0)
    ) INTO v_live_totals
    FROM public.surgeon_multiyear_metrics;

    SELECT jsonb_build_object(
        'lumbar_decomp_total', COALESCE(SUM(lumbar_decomp_total), 0),
        'lumbar_fusion_total', COALESCE(SUM(lumbar_fusion_total), 0),
        'cervical_decomp_total', COALESCE(SUM(cervical_decomp_total), 0),
        'cervical_fusion_total', COALESCE(SUM(cervical_fusion_total), 0),
        'cervical_cdr_total', COALESCE(SUM(cervical_cdr_total), 0),
        'cervical_acdf_total', COALESCE(SUM(cervical_acdf_total), 0)
    ) INTO v_staged_totals
    FROM etl_staging.surgeon_multiyear_metrics;

    RETURN jsonb_build_object(
        'live_surgeon_count', v_live_surgeons,
        'staged_surgeon_count', v_staged_surgeons,
        'surgeons_added', v_added_npis,
        'surgeons_removed', v_removed_npis,
        'live_surgeons_by_year', v_live_years,
        'staged_surgeons_by_year', v_staged_years,
        'live_procedure_totals', v_live_totals,
        'staged_procedure_totals', v_staged_totals
    );
END;
$$;

-- Publishing is refused unless the run still owns the staging tables, every year it
-- loaded has rows there, and (unless a year-range change is asked for on purpose) no
-- year that is live now would disappear. Staging and publishing share one advisory
-- lock, so they never run at the same time.
DROP FUNCTION IF EXISTS public.publish_etl_run(UUID);
CREATE OR REPLACE FUNCTION public.publish_etl_run(
    p_run_id            UUID,
    p_allow_year_change BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, etl_staging, pg_temp
AS $$
DECLARE
    v_status        TEXT;
    v_years         SMALLINT[];
    v_owner         UUID;
    v_staged_count  BIGINT;
    v_missing       SMALLINT[];
    v_live_years    SMALLINT[];
    v_dropped       SMALLINT[];
    v_summary       JSONB;
BEGIN
    -- Same lock id as etl/config.py ETL_ADVISORY_LOCK_ID
    PERFORM pg_advisory_xact_lock(727274001);

    SELECT status, years_included INTO v_status, v_years
    FROM public.etl_runs
    WHERE run_id = p_run_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'ETL run % not found.', p_run_id;
    END IF;

    IF v_status <> 'staged' THEN
        RAISE EXCEPTION 'ETL run % cannot be published from status %.', p_run_id, v_status;
    END IF;

    SELECT st.run_id INTO v_owner FROM etl_staging.staging_state st WHERE st.id = 1;
    IF v_owner IS DISTINCT FROM p_run_id THEN
        RAISE EXCEPTION 'ETL run % no longer owns the staging tables (they hold run %). Stage it again before publishing.',
            p_run_id, COALESCE(v_owner::TEXT, 'none');
    END IF;

    SELECT COUNT(*) INTO v_staged_count FROM etl_staging.surgeons;
    IF v_staged_count = 0 THEN
        RAISE EXCEPTION 'Refusing to publish empty etl_staging.surgeons for run %.', p_run_id;
    END IF;

    SELECT COALESCE(array_agg(y ORDER BY y), '{}')
    INTO v_missing
    FROM unnest(v_years) AS y
    WHERE NOT EXISTS (SELECT 1 FROM etl_staging.surgeon_cpt_yearly c WHERE c.data_year = y);
    IF cardinality(v_years) = 0 OR cardinality(v_missing) > 0 THEN
        RAISE EXCEPTION 'Run % has no staged rows for year(s) % of %; refusing to publish an incomplete load.',
            p_run_id, v_missing, v_years;
    END IF;

    SELECT COALESCE(array_agg(t.data_year ORDER BY t.data_year), '{}')
    INTO v_live_years
    FROM (SELECT DISTINCT c.data_year FROM public.surgeon_cpt_yearly c) t;

    SELECT COALESCE(array_agg(y ORDER BY y), '{}')
    INTO v_dropped
    FROM unnest(v_live_years) AS y
    WHERE NOT (y = ANY (v_years));
    IF cardinality(v_dropped) > 0 AND NOT COALESCE(p_allow_year_change, FALSE) THEN
        RAISE EXCEPTION 'Publishing run % would remove live year(s) %. Publish with the year-range change option only if that is intended.',
            p_run_id, v_dropped;
    END IF;

    v_summary := public.compute_staging_comparison();

    -- Atomic replacement within this transaction
    TRUNCATE TABLE
        public.surgeon_multiyear_metrics,
        public.surgeon_yearly_metrics,
        public.surgeon_cpt_yearly,
        public.surgeons,
        public.zip_centroids
    CASCADE;

    INSERT INTO public.zip_centroids
    SELECT * FROM etl_staging.zip_centroids;

    INSERT INTO public.surgeons (
        npi, entity_type_code, first_name, middle_name, last_name, name_suffix,
        credentials, full_name, search_name, gender, cms_specialty, primary_specialty,
        secondary_specialties, medical_school, graduation_year, facility_name,
        address_line_1, address_line_2, city, state_code, zip5, phone, phone_digits,
        latitude, longitude, address_source, dac_location_count, first_data_year,
        last_data_year, active_years_count, published_run_id, updated_at,
        medicare_credentials, clinician_file_credentials, credentials_conflict
    )
    SELECT
        npi, entity_type_code, first_name, middle_name, last_name, name_suffix,
        credentials, full_name, search_name, gender, cms_specialty, primary_specialty,
        secondary_specialties, medical_school, graduation_year, facility_name,
        address_line_1, address_line_2, city, state_code, zip5, phone, phone_digits,
        latitude, longitude, address_source, dac_location_count, first_data_year,
        last_data_year, active_years_count, p_run_id, NOW(),
        medicare_credentials, clinician_file_credentials, credentials_conflict
    FROM etl_staging.surgeons;

    INSERT INTO public.surgeon_cpt_yearly
    SELECT * FROM etl_staging.surgeon_cpt_yearly;

    INSERT INTO public.surgeon_yearly_metrics
    SELECT * FROM etl_staging.surgeon_yearly_metrics;

    INSERT INTO public.surgeon_multiyear_metrics (
        npi, years_min, years_max, years_active,
        lumbar_decomp_total, lumbar_decomp_suppressed, lumbar_decomp_years_reported,
        lumbar_fusion_total, lumbar_fusion_suppressed, lumbar_fusion_years_reported,
        lumbar_total, lumbar_has_suppressed_years, lumbar_ratio, lumbar_decomp_pct,
        cervical_decomp_total, cervical_decomp_suppressed, cervical_decomp_years_reported,
        cervical_fusion_total, cervical_fusion_suppressed, cervical_fusion_years_reported,
        cervical_acdf_total, cervical_acdf_suppressed, cervical_cdr_total, cervical_cdr_suppressed,
        cervical_total, cervical_has_suppressed_years, cervical_ratio, cervical_decomp_pct,
        combined_spine_total, lumbar_years_both_reported, cervical_years_both_reported
    )
    SELECT
        npi, years_min, years_max, years_active,
        lumbar_decomp_total, lumbar_decomp_suppressed, lumbar_decomp_years_reported,
        lumbar_fusion_total, lumbar_fusion_suppressed, lumbar_fusion_years_reported,
        lumbar_total, lumbar_has_suppressed_years, lumbar_ratio, lumbar_decomp_pct,
        cervical_decomp_total, cervical_decomp_suppressed, cervical_decomp_years_reported,
        cervical_fusion_total, cervical_fusion_suppressed, cervical_fusion_years_reported,
        cervical_acdf_total, cervical_acdf_suppressed, cervical_cdr_total, cervical_cdr_suppressed,
        cervical_total, cervical_has_suppressed_years, cervical_ratio, cervical_decomp_pct,
        combined_spine_total, lumbar_years_both_reported, cervical_years_both_reported
    FROM etl_staging.surgeon_multiyear_metrics;

    UPDATE public.etl_runs
    SET status = 'superseded'
    WHERE status = 'published' AND run_id <> p_run_id;

    UPDATE public.etl_runs
    SET
        status = 'published',
        published_at = NOW(),
        comparison_summary = v_summary
    WHERE run_id = p_run_id;

    RETURN v_summary;
END;
$$;

-- The two admin helpers are never callable through PUBLIC, on Supabase or on a
-- standalone PostgreSQL server (PostgreSQL grants EXECUTE to PUBLIC by default).
REVOKE ALL ON FUNCTION public.compute_staging_comparison() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.publish_etl_run(UUID, BOOLEAN) FROM PUBLIC;

-- Grants for Supabase's roles, each applied only where that role exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
       AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN

        GRANT SELECT ON public.v_surgeon_directory TO anon, authenticated;
        REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
            ON public.v_surgeon_directory FROM anon, authenticated;

        GRANT EXECUTE ON FUNCTION public.haversine_miles(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION)
            TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.search_surgeons_autocomplete(TEXT, INT)
            TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.get_surgeon_profile(TEXT)
            TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.search_motion_preserving_surgeons(TEXT, DOUBLE PRECISION, TEXT, NUMERIC, INT, INT, INT)
            TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.search_highest_volume_by_procedure(TEXT, DOUBLE PRECISION, TEXT, INT, INT)
            TO anon, authenticated;

        -- Supabase's default privileges grant EXECUTE on new functions to these roles
        REVOKE ALL ON FUNCTION public.compute_staging_comparison() FROM anon, authenticated;
        REVOKE ALL ON FUNCTION public.publish_etl_run(UUID, BOOLEAN) FROM anon, authenticated;
    END IF;

    -- Staging and publishing stay server-side (ETL / admin backend only)
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
        GRANT EXECUTE ON FUNCTION public.compute_staging_comparison() TO service_role;
        GRANT EXECUTE ON FUNCTION public.publish_etl_run(UUID, BOOLEAN) TO service_role;
    END IF;
END
$$;
