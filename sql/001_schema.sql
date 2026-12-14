-- ============================================================================
-- GlobalSpineEvidence.org - Milestone 1 Database Schema (PostgreSQL / Supabase)
-- ============================================================================
-- Compatible with both Supabase PostgreSQL 15/17 and standalone PostgreSQL.
-- Implements:
--   - U.S. ZIP5 geolocation lookup table (Census ZCTA + GeoNames PO/unique ZIPs)
--   - Strict Type-1 Individual clinician spine surgeon directory (Ent_Cd = 'I')
--   - Primary-index CPT yearly counts (multilevel add-on codes excluded by schema)
--   - Yearly and pooled multi-year Lumbar & Cervical metrics with CMS <11 NULL
--     privacy suppression rules (NULL + explicit flags, never 0 for suppressed)
--   - Per-procedure counts (including ACDF 22551 and Cervical CDR 22856)
--   - Staged ETL run & pre-publish comparison support (etl_staging -> public)
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS etl_staging;

-- Enable trigram indexing for fast surgeon name autocomplete.
-- On Supabase, extensions live in the "extensions" schema; on vanilla Postgres,
-- they install into public. Both schemas are included in function search_paths.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'extensions') THEN
        CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
        CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
    ELSE
        CREATE EXTENSION IF NOT EXISTS pg_trgm;
        CREATE EXTENSION IF NOT EXISTS pgcrypto;
    END IF;
END
$$;

-- ============================================================================
-- 1. ETL Run Audit & Pre-Publish Tracking
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.etl_runs (
    run_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ,
    published_at        TIMESTAMPTZ,
    status              TEXT NOT NULL
                        CHECK (status IN ('running', 'staged', 'published', 'failed', 'superseded')),
    years_included      SMALLINT[] NOT NULL DEFAULT '{}',
    source_metadata     JSONB NOT NULL DEFAULT '{}'::jsonb,
    audit_counts        JSONB NOT NULL DEFAULT '{}'::jsonb,
    comparison_summary  JSONB NOT NULL DEFAULT '{}'::jsonb,
    notes               TEXT
);

CREATE INDEX IF NOT EXISTS idx_etl_runs_status_started
    ON public.etl_runs (status, started_at DESC);

-- ============================================================================
-- 2. U.S. ZIP5 Geolocation Lookup Table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.zip_centroids (
    zip5        CHAR(5) PRIMARY KEY CHECK (zip5 ~ '^[0-9]{5}$'),
    latitude    DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90.0 AND 90.0),
    longitude   DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180.0 AND 180.0),
    city        TEXT,
    state_code  VARCHAR(2),
    source      TEXT NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_zip_centroids_lat_lng
    ON public.zip_centroids (latitude, longitude);

-- ============================================================================
-- 3. Spine Surgeons Directory (Individual Type-1 NPIs Only)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.surgeons (
    npi                     VARCHAR(10) PRIMARY KEY CHECK (npi ~ '^[0-9]{10}$'),
    entity_type_code        CHAR(1) NOT NULL DEFAULT 'I' CHECK (entity_type_code = 'I'),
    first_name              TEXT NOT NULL,
    middle_name             TEXT,
    last_name               TEXT NOT NULL,
    name_suffix             TEXT,
    credentials             TEXT,
    full_name               TEXT NOT NULL,
    search_name             TEXT NOT NULL,
    gender                  CHAR(1),
    cms_specialty           TEXT NOT NULL
                            CHECK (cms_specialty IN ('Orthopedic Surgery', 'Neurosurgery')),
    primary_specialty       TEXT,
    secondary_specialties   TEXT[] NOT NULL DEFAULT '{}',
    medical_school          TEXT,
    graduation_year         SMALLINT,
    facility_name           TEXT,
    address_line_1          TEXT,
    address_line_2          TEXT,
    city                    TEXT,
    state_code              VARCHAR(2),
    zip5                    CHAR(5) CHECK (zip5 IS NULL OR zip5 ~ '^[0-9]{5}$'),
    phone                   TEXT,
    phone_digits            VARCHAR(15),
    latitude                DOUBLE PRECISION CHECK (latitude IS NULL OR latitude BETWEEN -90.0 AND 90.0),
    longitude               DOUBLE PRECISION CHECK (longitude IS NULL OR longitude BETWEEN -180.0 AND 180.0),
    address_source          TEXT NOT NULL CHECK (address_source IN ('dac_ndf', 'cms_prov_svc')),
    dac_location_count      SMALLINT NOT NULL DEFAULT 0,
    first_data_year         SMALLINT NOT NULL,
    last_data_year          SMALLINT NOT NULL,
    active_years_count      SMALLINT NOT NULL,
    published_run_id        UUID REFERENCES public.etl_runs(run_id),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigram indexes for fast Tab 1 autocomplete (works whether pg_trgm is in public or extensions)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_opclass c JOIN pg_namespace n ON n.oid = c.opcnamespace
               WHERE c.opcname = 'gin_trgm_ops' AND n.nspname = 'extensions') THEN
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_surgeons_search_name_trgm ON public.surgeons USING GIN (search_name extensions.gin_trgm_ops)';
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_surgeons_last_name_trgm ON public.surgeons USING GIN (lower(last_name) extensions.gin_trgm_ops)';
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_surgeons_full_name_trgm ON public.surgeons USING GIN (lower(full_name) extensions.gin_trgm_ops)';
    ELSE
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_surgeons_search_name_trgm ON public.surgeons USING GIN (search_name gin_trgm_ops)';
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_surgeons_last_name_trgm ON public.surgeons USING GIN (lower(last_name) gin_trgm_ops)';
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_surgeons_full_name_trgm ON public.surgeons USING GIN (lower(full_name) gin_trgm_ops)';
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_surgeons_last_first_btree
    ON public.surgeons (lower(last_name), lower(first_name));

-- Bounding-box index for Tab 2 and Tab 3 radius searches
CREATE INDEX IF NOT EXISTS idx_surgeons_lat_lng
    ON public.surgeons (latitude, longitude)
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_surgeons_zip5
    ON public.surgeons (zip5);

CREATE INDEX IF NOT EXISTS idx_surgeons_state_specialty
    ON public.surgeons (state_code, cms_specialty);

-- ============================================================================
-- 4. Per-CPT Yearly Primary Index Procedure Counts
-- ============================================================================
-- Only the 16 primary index spine CPT codes are permitted; multilevel add-on
-- codes (63048, 63035, 22634, 22632, 22614, 22840, 22842, 22853) are excluded
-- both in ETL filtering and by this schema CHECK constraint.
CREATE TABLE IF NOT EXISTS public.surgeon_cpt_yearly (
    npi                 VARCHAR(10) NOT NULL REFERENCES public.surgeons(npi) ON DELETE CASCADE,
    data_year           SMALLINT NOT NULL CHECK (data_year >= 2013 AND data_year <= 2100),
    hcpcs_cd            VARCHAR(5) NOT NULL CHECK (
                            hcpcs_cd IN (
                                '63047', '63030', '63005', '63017',  -- lumbar_decomp
                                '22633', '22630', '22612', '22558',  -- lumbar_fusion
                                '63020', '63045', '63001', '63015',  -- cervical_decomp
                                '22856',                              -- cervical_cdr
                                '22551', '22554', '22600'             -- cervical_fusion
                            )
                        ),
    cpt_group           TEXT NOT NULL CHECK (
                            cpt_group IN (
                                'lumbar_decomp',
                                'lumbar_fusion',
                                'cervical_decomp',
                                'cervical_cdr',
                                'cervical_fusion'
                            )
                        ),
    tot_benes           INT NOT NULL CHECK (tot_benes >= 11),
    tot_srvcs           NUMERIC(10,1) NOT NULL CHECK (tot_srvcs >= 11),
    tot_bene_day_srvcs  INT NOT NULL CHECK (tot_bene_day_srvcs >= 11),
    PRIMARY KEY (npi, data_year, hcpcs_cd)
);

CREATE INDEX IF NOT EXISTS idx_surgeon_cpt_yearly_group_year
    ON public.surgeon_cpt_yearly (cpt_group, data_year);

CREATE INDEX IF NOT EXISTS idx_surgeon_cpt_yearly_hcpcs_year
    ON public.surgeon_cpt_yearly (hcpcs_cd, data_year);

-- ============================================================================
-- 5. Per-Surgeon Yearly Spine Metrics (CMS <11 Privacy Suppression Preserved)
-- ============================================================================
-- When CMS omits/suppresses a CPT group (Tot_Benes < 11), the count is stored
-- as NULL (NEVER 0) with *_suppressed = TRUE. Single-year ratios are NULL
-- whenever either numerator or denominator is NULL.
CREATE TABLE IF NOT EXISTS public.surgeon_yearly_metrics (
    npi                         VARCHAR(10) NOT NULL REFERENCES public.surgeons(npi) ON DELETE CASCADE,
    data_year                   SMALLINT NOT NULL CHECK (data_year >= 2013 AND data_year <= 2100),

    -- Lumbar Spine
    lumbar_decomp               INT CHECK (lumbar_decomp IS NULL OR lumbar_decomp >= 11),
    lumbar_decomp_suppressed    BOOLEAN NOT NULL,
    lumbar_fusion               INT CHECK (lumbar_fusion IS NULL OR lumbar_fusion >= 11),
    lumbar_fusion_suppressed    BOOLEAN NOT NULL,
    lumbar_total                INT CHECK (lumbar_total IS NULL OR lumbar_total >= 11),
    lumbar_has_suppressed       BOOLEAN NOT NULL,
    lumbar_ratio                NUMERIC(10,2),
    lumbar_decomp_pct           NUMERIC(5,1),

    -- Cervical Spine (cervical_cdr 22856 tracked separately and displayed alongside)
    cervical_decomp             INT CHECK (cervical_decomp IS NULL OR cervical_decomp >= 11),
    cervical_decomp_suppressed  BOOLEAN NOT NULL,
    cervical_fusion             INT CHECK (cervical_fusion IS NULL OR cervical_fusion >= 11),
    cervical_fusion_suppressed  BOOLEAN NOT NULL,
    cervical_acdf               INT CHECK (cervical_acdf IS NULL OR cervical_acdf >= 11),
    cervical_acdf_suppressed    BOOLEAN NOT NULL,
    cervical_cdr                INT CHECK (cervical_cdr IS NULL OR cervical_cdr >= 11),
    cervical_cdr_suppressed     BOOLEAN NOT NULL,
    cervical_total              INT CHECK (cervical_total IS NULL OR cervical_total >= 11),
    cervical_has_suppressed     BOOLEAN NOT NULL,
    cervical_ratio              NUMERIC(10,2),
    cervical_decomp_pct         NUMERIC(5,1),

    PRIMARY KEY (npi, data_year),
    CONSTRAINT chk_yearly_lumbar_ratio_null_when_suppressed CHECK (
        (lumbar_decomp IS NOT NULL AND lumbar_fusion IS NOT NULL) OR lumbar_ratio IS NULL
    ),
    CONSTRAINT chk_yearly_cervical_ratio_null_when_suppressed CHECK (
        (cervical_decomp IS NOT NULL AND cervical_fusion IS NOT NULL) OR cervical_ratio IS NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_surgeon_yearly_metrics_year
    ON public.surgeon_yearly_metrics (data_year);

-- ============================================================================
-- 6. Pooled Multi-Year Surgeon Metrics (Powers Tabs 1, 2, and 3)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.surgeon_multiyear_metrics (
    npi                             VARCHAR(10) PRIMARY KEY REFERENCES public.surgeons(npi) ON DELETE CASCADE,
    years_min                       SMALLINT NOT NULL,
    years_max                       SMALLINT NOT NULL,
    years_active                    SMALLINT NOT NULL,

    -- Lumbar pooled multi-year
    lumbar_decomp_total             INT CHECK (lumbar_decomp_total IS NULL OR lumbar_decomp_total >= 11),
    lumbar_decomp_suppressed        BOOLEAN NOT NULL,
    lumbar_decomp_years_reported    SMALLINT NOT NULL DEFAULT 0,
    lumbar_fusion_total             INT CHECK (lumbar_fusion_total IS NULL OR lumbar_fusion_total >= 11),
    lumbar_fusion_suppressed        BOOLEAN NOT NULL,
    lumbar_fusion_years_reported    SMALLINT NOT NULL DEFAULT 0,
    lumbar_total                    INT CHECK (lumbar_total IS NULL OR lumbar_total >= 11),
    lumbar_has_suppressed_years     BOOLEAN NOT NULL,
    lumbar_ratio                    NUMERIC(10,2),
    lumbar_decomp_pct               NUMERIC(5,1),

    -- Cervical pooled multi-year
    cervical_decomp_total           INT CHECK (cervical_decomp_total IS NULL OR cervical_decomp_total >= 11),
    cervical_decomp_suppressed      BOOLEAN NOT NULL,
    cervical_decomp_years_reported  SMALLINT NOT NULL DEFAULT 0,
    cervical_fusion_total           INT CHECK (cervical_fusion_total IS NULL OR cervical_fusion_total >= 11),
    cervical_fusion_suppressed      BOOLEAN NOT NULL,
    cervical_fusion_years_reported  SMALLINT NOT NULL DEFAULT 0,
    cervical_acdf_total             INT CHECK (cervical_acdf_total IS NULL OR cervical_acdf_total >= 11),
    cervical_acdf_suppressed        BOOLEAN NOT NULL,
    cervical_cdr_total              INT CHECK (cervical_cdr_total IS NULL OR cervical_cdr_total >= 11),
    cervical_cdr_suppressed         BOOLEAN NOT NULL,
    cervical_total                  INT CHECK (cervical_total IS NULL OR cervical_total >= 11),
    cervical_has_suppressed_years   BOOLEAN NOT NULL,
    cervical_ratio                  NUMERIC(10,2),
    cervical_decomp_pct             NUMERIC(5,1),

    -- Combined spine total (for search tie-breaking / admin summary)
    combined_spine_total            INT NOT NULL CHECK (combined_spine_total >= 11),

    CONSTRAINT chk_multi_lumbar_ratio_null_when_suppressed CHECK (
        (lumbar_decomp_total IS NOT NULL AND lumbar_fusion_total IS NOT NULL) OR lumbar_ratio IS NULL
    ),
    CONSTRAINT chk_multi_cervical_ratio_null_when_suppressed CHECK (
        (cervical_decomp_total IS NOT NULL AND cervical_fusion_total IS NOT NULL) OR cervical_ratio IS NULL
    )
);

-- Indexes tuned for Tab 2 (Motion-Preserving Thresholds) & Tab 3 (Procedure Volumes)
CREATE INDEX IF NOT EXISTS idx_multi_lumbar_motion_preserving
    ON public.surgeon_multiyear_metrics (lumbar_ratio DESC, lumbar_total DESC)
    WHERE lumbar_ratio > 3.0 AND lumbar_total >= 15;

CREATE INDEX IF NOT EXISTS idx_multi_cervical_motion_preserving
    ON public.surgeon_multiyear_metrics (cervical_ratio DESC, cervical_total DESC)
    WHERE cervical_ratio > 1.5 AND cervical_total >= 15;

CREATE INDEX IF NOT EXISTS idx_multi_lumbar_decomp_vol
    ON public.surgeon_multiyear_metrics (lumbar_decomp_total DESC)
    WHERE lumbar_decomp_total IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_multi_cervical_decomp_vol
    ON public.surgeon_multiyear_metrics (cervical_decomp_total DESC)
    WHERE cervical_decomp_total IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_multi_cervical_cdr_vol
    ON public.surgeon_multiyear_metrics (cervical_cdr_total DESC)
    WHERE cervical_cdr_total IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_multi_cervical_acdf_vol
    ON public.surgeon_multiyear_metrics (cervical_acdf_total DESC)
    WHERE cervical_acdf_total IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_multi_lumbar_fusion_vol
    ON public.surgeon_multiyear_metrics (lumbar_fusion_total DESC)
    WHERE lumbar_fusion_total IS NOT NULL;

-- ============================================================================
-- 7. Staging Tables (Mirror Structure for Zero-Downtime Pre-Publish Refresh)
-- ============================================================================
CREATE TABLE IF NOT EXISTS etl_staging.zip_centroids (LIKE public.zip_centroids INCLUDING DEFAULTS);
CREATE TABLE IF NOT EXISTS etl_staging.surgeons (LIKE public.surgeons INCLUDING DEFAULTS);
CREATE TABLE IF NOT EXISTS etl_staging.surgeon_cpt_yearly (LIKE public.surgeon_cpt_yearly INCLUDING DEFAULTS);
CREATE TABLE IF NOT EXISTS etl_staging.surgeon_yearly_metrics (LIKE public.surgeon_yearly_metrics INCLUDING DEFAULTS);
CREATE TABLE IF NOT EXISTS etl_staging.surgeon_multiyear_metrics (LIKE public.surgeon_multiyear_metrics INCLUDING DEFAULTS);

-- Coverage columns: years in which BOTH counts of a ratio were published. Added the same
-- way to the live and staging tables so both keep the same column order on old and new installs.
ALTER TABLE public.surgeon_multiyear_metrics
    ADD COLUMN IF NOT EXISTS lumbar_years_both_reported SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE public.surgeon_multiyear_metrics
    ADD COLUMN IF NOT EXISTS cervical_years_both_reported SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE etl_staging.surgeon_multiyear_metrics
    ADD COLUMN IF NOT EXISTS lumbar_years_both_reported SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE etl_staging.surgeon_multiyear_metrics
    ADD COLUMN IF NOT EXISTS cervical_years_both_reported SMALLINT NOT NULL DEFAULT 0;

-- Credentials as each source gives them. When the Medicare file and the clinician file name
-- different professional degrees (MD, DO, PA, NP), the displayed `credentials` is left empty
-- and `credentials_conflict` is true, so the entry can be reviewed before a degree is shown.
ALTER TABLE public.surgeons ADD COLUMN IF NOT EXISTS medicare_credentials TEXT;
ALTER TABLE public.surgeons ADD COLUMN IF NOT EXISTS clinician_file_credentials TEXT;
ALTER TABLE public.surgeons ADD COLUMN IF NOT EXISTS credentials_conflict BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE etl_staging.surgeons ADD COLUMN IF NOT EXISTS medicare_credentials TEXT;
ALTER TABLE etl_staging.surgeons ADD COLUMN IF NOT EXISTS clinician_file_credentials TEXT;
ALTER TABLE etl_staging.surgeons ADD COLUMN IF NOT EXISTS credentials_conflict BOOLEAN NOT NULL DEFAULT FALSE;

-- Which run the staging tables hold right now (one row). publish_etl_run() refuses any
-- run that is not this one, so an older staged run can never go live with newer rows.
CREATE TABLE IF NOT EXISTS etl_staging.staging_state (
    id          SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    run_id      UUID NOT NULL,
    staged_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 8. Row Level Security & Supabase Public Read-Only Policies
-- ============================================================================
ALTER TABLE public.zip_centroids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surgeons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surgeon_cpt_yearly ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surgeon_yearly_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surgeon_multiyear_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.etl_runs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
       AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN

        -- Public read-only access for directory search tables
        DROP POLICY IF EXISTS "public_read_zip_centroids" ON public.zip_centroids;
        CREATE POLICY "public_read_zip_centroids" ON public.zip_centroids
            FOR SELECT TO anon, authenticated USING (true);

        DROP POLICY IF EXISTS "public_read_surgeons" ON public.surgeons;
        CREATE POLICY "public_read_surgeons" ON public.surgeons
            FOR SELECT TO anon, authenticated USING (true);

        DROP POLICY IF EXISTS "public_read_surgeon_cpt_yearly" ON public.surgeon_cpt_yearly;
        CREATE POLICY "public_read_surgeon_cpt_yearly" ON public.surgeon_cpt_yearly
            FOR SELECT TO anon, authenticated USING (true);

        DROP POLICY IF EXISTS "public_read_surgeon_yearly_metrics" ON public.surgeon_yearly_metrics;
        CREATE POLICY "public_read_surgeon_yearly_metrics" ON public.surgeon_yearly_metrics
            FOR SELECT TO anon, authenticated USING (true);

        DROP POLICY IF EXISTS "public_read_surgeon_multiyear_metrics" ON public.surgeon_multiyear_metrics;
        CREATE POLICY "public_read_surgeon_multiyear_metrics" ON public.surgeon_multiyear_metrics
            FOR SELECT TO anon, authenticated USING (true);

        -- etl_runs (load history) has no policy for anon or authenticated: a signed-in
        -- account is not an administrator, so only the database owner and Supabase's
        -- server-side service_role (which bypasses RLS) can read it.
        DROP POLICY IF EXISTS "authenticated_read_etl_runs" ON public.etl_runs;

        GRANT USAGE ON SCHEMA public TO anon, authenticated;
        GRANT SELECT ON
            public.zip_centroids,
            public.surgeons,
            public.surgeon_cpt_yearly,
            public.surgeon_yearly_metrics,
            public.surgeon_multiyear_metrics
        TO anon, authenticated;

        -- Supabase's default privileges give anon/authenticated full write rights on
        -- every new public table. RLS already blocks those writes; these revokes make
        -- the grants themselves read-only as well.
        REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON
            public.zip_centroids,
            public.surgeons,
            public.surgeon_cpt_yearly,
            public.surgeon_yearly_metrics,
            public.surgeon_multiyear_metrics,
            public.etl_runs
        FROM anon, authenticated;
        REVOKE ALL ON public.etl_runs FROM anon, authenticated;

        -- Keep etl_staging completely hidden from anon/authenticated
        REVOKE ALL ON SCHEMA etl_staging FROM PUBLIC, anon, authenticated;
    END IF;
END
$$;
