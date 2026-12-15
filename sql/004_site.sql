-- ============================================================================
-- GlobalSpineEvidence.org: website tables and functions (Milestone 2)
-- ============================================================================
-- Run after 001_schema.sql and 002_views_and_functions.sql. Safe to run again:
-- every object is created with IF NOT EXISTS or CREATE OR REPLACE.
--
-- What it adds:
--   1. Tab 2 search with two groups (Dr. Ferree's decision of Dec 14, 2026):
--      decompression-focused surgeons first, then surgeons with a numeric ratio.
--   2. Website content: videos and evidence library items, edited from /admin.
--   3. Surgeon nominations from the public form.
--   4. Site administrators and the admin functions behind /admin, including the
--      yearly data comparison and the Publish step.
--   5. get_data_coverage(): which years are live, for the site's coverage notes.
--   6. zip_is_known() and get_region_years(): help the search pages tell an unknown
--      ZIP from an empty search and show which years each pooled count adds up.
--
-- Public visitors (Supabase role anon) can only read published content and call the
-- search and nomination functions. Every admin function checks is_site_admin()
-- itself, so a signed-in account that is not on the admin list gets nothing.
-- ============================================================================

-- ============================================================================
-- 1. Site administrators
-- ============================================================================
-- One row per Supabase Auth user who may use /admin. Add the site owner after his
-- account exists (Supabase dashboard > Authentication > Users shows the user id):
--   INSERT INTO public.site_admins (user_id, note) VALUES ('<user id>', 'Bret Ferree');
CREATE TABLE IF NOT EXISTS public.site_admins (
    user_id     UUID PRIMARY KEY,
    note        TEXT,
    added_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.site_admins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_site_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT auth.uid() IS NOT NULL
       AND EXISTS (SELECT 1 FROM public.site_admins a WHERE a.user_id = auth.uid());
$$;

-- Raises when the caller is not a site administrator.
CREATE OR REPLACE FUNCTION public.require_site_admin()
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NOT public.is_site_admin() THEN
        RAISE EXCEPTION 'Not authorised' USING ERRCODE = '42501';
    END IF;
END;
$$;

-- ============================================================================
-- 2. Website content
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.site_videos (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    youtube_id      TEXT NOT NULL UNIQUE CHECK (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
    title           TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
    summary         TEXT NOT NULL DEFAULT '' CHECK (length(summary) <= 2000),
    thumbnail_url   TEXT CHECK (thumbnail_url IS NULL OR thumbnail_url ~ '^https://'),
    episode_number  SMALLINT CHECK (episode_number IS NULL OR episode_number BETWEEN 1 AND 99),
    sort_order      INT NOT NULL DEFAULT 0,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.site_videos ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.evidence_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_type       TEXT NOT NULL CHECK (item_type IN ('trial', 'guideline', 'review', 'other')),
    title           TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 300),
    summary         TEXT NOT NULL CHECK (length(trim(summary)) BETWEEN 1 AND 4000),
    source          TEXT NOT NULL CHECK (length(trim(source)) BETWEEN 1 AND 300),
    source_url      TEXT CHECK (source_url IS NULL OR source_url ~ '^https?://'),
    published_on    DATE NOT NULL,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.evidence_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.nominations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    your_name       TEXT NOT NULL,
    your_email      TEXT NOT NULL,
    surgeon_name    TEXT NOT NULL,
    message         TEXT NOT NULL
);
ALTER TABLE public.nominations ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_nominations_created ON public.nominations (created_at DESC);
-- Whether the office email for a nomination went out: 'pending' until the website
-- records the answer, then 'sent', 'failed' or 'not_set_up' (no email settings).
ALTER TABLE public.nominations
    ADD COLUMN IF NOT EXISTS email_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (email_status IN ('pending', 'sent', 'failed', 'not_set_up'));

-- Published content is readable by everyone; nothing is writable except through the
-- admin functions below.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
       AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN

        DROP POLICY IF EXISTS "public_read_published_videos" ON public.site_videos;
        CREATE POLICY "public_read_published_videos" ON public.site_videos
            FOR SELECT TO anon, authenticated USING (is_published);

        DROP POLICY IF EXISTS "public_read_published_evidence" ON public.evidence_items;
        CREATE POLICY "public_read_published_evidence" ON public.evidence_items
            FOR SELECT TO anon, authenticated USING (is_published);

        GRANT SELECT ON public.site_videos, public.evidence_items TO anon, authenticated;
        REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
            ON public.site_videos, public.evidence_items FROM anon, authenticated;
        REVOKE ALL ON public.nominations, public.site_admins FROM anon, authenticated;
    END IF;
END
$$;

-- ============================================================================
-- 3. Tab 2: Find Motion-Preserving Surgeons Near Your ZIP Code (two groups)
-- ============================================================================
-- Group 'decompression_focused': at least p_min_volume (15) decompressions reported
-- for the region across 2019 to 2024 and no fusion count published for that region in
-- any year (CMS hides a count when fewer than 11 patients had that code that year).
-- Sorted by decompression volume, then distance.
-- Group 'numeric_ratio': the Milestone 1 rule: pooled ratio above the threshold
-- (> 3.0 lumbar, > 1.5 cervical) and region volume >= p_min_volume, sorted by the exact
-- pooled ratio, then distance.
-- The decompression-focused group always comes first; p_numeric_only = TRUE leaves it out.
CREATE OR REPLACE FUNCTION public.search_tab2_surgeons(
    p_zip5          TEXT,
    p_radius_miles  DOUBLE PRECISION DEFAULT 50,
    p_region        TEXT DEFAULT 'lumbar',
    p_numeric_only  BOOLEAN DEFAULT FALSE,
    p_limit         INT DEFAULT 100,
    p_offset        INT DEFAULT 0
)
RETURNS TABLE (
    result_group            TEXT,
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
    group_total             BIGINT,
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
    v_min_vol       INT := 15;
    v_numeric_only  BOOLEAN := COALESCE(p_numeric_only, FALSE);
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

    v_min_ratio := CASE WHEN v_region = 'lumbar' THEN 3.0 ELSE 1.5 END;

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
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_total ELSE m.cervical_decomp_total END AS c_decomp,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_fusion_total ELSE m.cervical_fusion_total END AS c_fusion,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_total ELSE m.cervical_total END AS c_total,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_ratio ELSE m.cervical_ratio END AS c_ratio,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_pct ELSE m.cervical_decomp_pct END AS c_pct,
            m.cervical_cdr_total AS c_cdr,
            m.years_min AS c_years_min,
            m.years_max AS c_years_max,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_has_suppressed_years ELSE m.cervical_has_suppressed_years END AS c_supp,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_years_reported ELSE m.cervical_decomp_years_reported END AS c_dyr,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_fusion_years_reported ELSE m.cervical_fusion_years_reported END AS c_fyr,
            CASE WHEN v_region = 'lumbar' THEN m.lumbar_years_both_reported ELSE m.cervical_years_both_reported END AS c_byr
        FROM public.surgeons s
        JOIN public.surgeon_multiyear_metrics m ON m.npi = s.npi
        WHERE
            s.latitude IS NOT NULL
            AND s.longitude IS NOT NULL
            AND s.latitude BETWEEN (v_origin_lat - v_lat_delta) AND (v_origin_lat + v_lat_delta)
            AND (v_lng_wraps OR s.longitude BETWEEN (v_origin_lng - v_lng_delta) AND (v_origin_lng + v_lng_delta))
    ),
    in_radius AS (
        SELECT c.* FROM candidates c WHERE c.raw_dist <= v_radius
    ),
    grouped AS (
        -- Group 1: decompression-focused (no fusion count published in any year)
        SELECT
            'decompression_focused'::TEXT AS g,
            1 AS g_order,
            r.*,
            NULL::NUMERIC AS exact_ratio
        FROM in_radius r
        WHERE NOT v_numeric_only
          AND r.c_decomp IS NOT NULL
          AND r.c_decomp >= v_min_vol
          AND r.c_fusion IS NULL
        UNION ALL
        -- Group 2: numeric pooled ratio above the threshold (Milestone 1 rule)
        SELECT
            'numeric_ratio'::TEXT AS g,
            2 AS g_order,
            r.*,
            (r.c_decomp::NUMERIC / r.c_fusion::NUMERIC) AS exact_ratio
        FROM in_radius r
        WHERE r.c_decomp IS NOT NULL
          AND r.c_fusion IS NOT NULL
          AND r.c_fusion > 0
          AND r.c_total >= v_min_vol
          AND (r.c_decomp::NUMERIC / r.c_fusion::NUMERIC) > v_min_ratio
    )
    SELECT
        q.g,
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
        ROUND(q.raw_dist::NUMERIC, 1),
        v_region,
        q.c_ratio,
        q.c_pct,
        q.c_decomp,
        q.c_fusion,
        q.c_total,
        q.c_cdr,
        q.c_years_min,
        q.c_years_max,
        q.c_supp,
        q.c_dyr,
        q.c_fyr,
        q.c_byr,
        COUNT(*) OVER (PARTITION BY q.g),
        COUNT(*) OVER ()
    FROM grouped q
    ORDER BY
        q.g_order ASC,
        CASE WHEN q.g_order = 1 THEN q.c_decomp END DESC NULLS LAST,
        q.exact_ratio DESC NULLS LAST,
        q.raw_dist ASC,
        q.c_total DESC NULLS LAST,
        q.npi ASC
    LIMIT v_lim OFFSET v_off;
END;
$$;

-- ============================================================================
-- 3b. Helpers for the search pages
-- ============================================================================
-- Is this ZIP code in the ZIP table? Both ZIP searches return no rows for a ZIP they
-- cannot place, so the page asks this to tell an unknown ZIP from "no surgeons nearby".
CREATE OR REPLACE FUNCTION public.zip_is_known(p_zip5 TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.zip_centroids z
        WHERE z.zip5 = regexp_replace(COALESCE(p_zip5, ''), '[^0-9]', '', 'g')
    );
$$;

-- For the surgeons on one page of results: the pooled regional counts and the years in
-- which CMS published each of them, so the page can show which years a pooled ratio
-- adds up and work the ratio out from the counts without rounding them first.
-- p_npis is a JSON array of NPIs (at most 500).
CREATE OR REPLACE FUNCTION public.get_region_years(p_npis JSONB, p_region TEXT DEFAULT 'lumbar')
RETURNS TABLE (
    npi             VARCHAR(10),
    decomp_total    INT,
    fusion_total    INT,
    decomp_years    SMALLINT[],
    fusion_years    SMALLINT[]
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_region    TEXT := lower(trim(COALESCE(p_region, 'lumbar')));
    v_npis      TEXT[];
BEGIN
    IF v_region NOT IN ('lumbar', 'cervical') THEN
        RAISE EXCEPTION 'Invalid spine region: %. Must be lumbar or cervical.', v_region;
    END IF;
    IF p_npis IS NULL OR jsonb_typeof(p_npis) <> 'array' THEN
        RETURN;
    END IF;
    SELECT array_agg(DISTINCT e) INTO v_npis
    FROM jsonb_array_elements_text(p_npis) AS e
    WHERE e ~ '^[0-9]{10}$';
    IF v_npis IS NULL THEN
        RETURN;
    END IF;
    IF cardinality(v_npis) > 500 THEN
        RAISE EXCEPTION 'Too many surgeons in one request (at most 500).';
    END IF;

    RETURN QUERY
    SELECT
        m.npi,
        CASE WHEN v_region = 'lumbar' THEN m.lumbar_decomp_total ELSE m.cervical_decomp_total END,
        CASE WHEN v_region = 'lumbar' THEN m.lumbar_fusion_total ELSE m.cervical_fusion_total END,
        COALESCE((
            SELECT array_agg(y.data_year ORDER BY y.data_year)
            FROM public.surgeon_yearly_metrics y
            WHERE y.npi = m.npi
              AND (CASE WHEN v_region = 'lumbar' THEN y.lumbar_decomp ELSE y.cervical_decomp END) IS NOT NULL
        ), ARRAY[]::SMALLINT[]),
        COALESCE((
            SELECT array_agg(y.data_year ORDER BY y.data_year)
            FROM public.surgeon_yearly_metrics y
            WHERE y.npi = m.npi
              AND (CASE WHEN v_region = 'lumbar' THEN y.lumbar_fusion ELSE y.cervical_fusion END) IS NOT NULL
        ), ARRAY[]::SMALLINT[])
    FROM public.surgeon_multiyear_metrics m
    WHERE m.npi = ANY (v_npis);
END;
$$;

-- ============================================================================
-- 4. Public content and coverage functions
-- ============================================================================
CREATE OR REPLACE FUNCTION public.list_site_videos()
RETURNS TABLE (
    id              UUID,
    youtube_id      TEXT,
    title           TEXT,
    summary         TEXT,
    thumbnail_url   TEXT,
    episode_number  SMALLINT,
    sort_order      INT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
    SELECT v.id, v.youtube_id, v.title, v.summary, v.thumbnail_url, v.episode_number, v.sort_order
    FROM public.site_videos v
    WHERE v.is_published
    ORDER BY v.sort_order ASC, v.episode_number ASC NULLS LAST, v.created_at ASC;
$$;

CREATE OR REPLACE FUNCTION public.list_evidence_items()
RETURNS TABLE (
    id              UUID,
    item_type       TEXT,
    title           TEXT,
    summary         TEXT,
    source          TEXT,
    source_url      TEXT,
    published_on    DATE
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
    SELECT e.id, e.item_type, e.title, e.summary, e.source, e.source_url, e.published_on
    FROM public.evidence_items e
    WHERE e.is_published
    ORDER BY e.published_on DESC, e.created_at DESC;
$$;

-- Which data is live: the published run's years and time, and the surgeon count.
-- Reads etl_runs (closed to visitors) through SECURITY DEFINER and returns only these
-- few public facts.
CREATE OR REPLACE FUNCTION public.get_data_coverage()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT jsonb_build_object(
        'live_run_id', r.run_id,
        'published_at', r.published_at,
        'years_included', COALESCE(to_jsonb(r.years_included), '[]'::jsonb),
        'surgeon_count', (SELECT COUNT(*) FROM public.surgeons)
    )
    FROM (SELECT 1) one
    LEFT JOIN LATERAL (
        SELECT run_id, published_at, years_included
        FROM public.etl_runs
        WHERE status = 'published'
        ORDER BY published_at DESC NULLS LAST
        LIMIT 1
    ) r ON TRUE;
$$;

-- The public nomination form. Saves the nomination; the website emails the office.
CREATE OR REPLACE FUNCTION public.submit_nomination(
    p_your_name     TEXT,
    p_your_email    TEXT,
    p_surgeon_name  TEXT,
    p_message       TEXT
)
RETURNS UUID
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_name      TEXT := trim(COALESCE(p_your_name, ''));
    v_email     TEXT := lower(trim(COALESCE(p_your_email, '')));
    v_surgeon   TEXT := trim(COALESCE(p_surgeon_name, ''));
    v_message   TEXT := trim(COALESCE(p_message, ''));
    v_id        UUID;
BEGIN
    IF length(v_name) < 1 OR length(v_name) > 120 THEN
        RAISE EXCEPTION 'invalid_your_name' USING ERRCODE = '22023';
    END IF;
    IF length(v_email) > 254 OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        RAISE EXCEPTION 'invalid_your_email' USING ERRCODE = '22023';
    END IF;
    IF length(v_surgeon) < 1 OR length(v_surgeon) > 200 THEN
        RAISE EXCEPTION 'invalid_surgeon_name' USING ERRCODE = '22023';
    END IF;
    IF length(v_message) < 1 OR length(v_message) > 2000 THEN
        RAISE EXCEPTION 'invalid_message' USING ERRCODE = '22023';
    END IF;
    -- A ceiling against floods from a script: at most 60 nominations an hour site-wide.
    IF (SELECT COUNT(*) FROM public.nominations WHERE created_at > NOW() - INTERVAL '1 hour') >= 60 THEN
        RAISE EXCEPTION 'too_many_nominations' USING ERRCODE = '54000';
    END IF;

    INSERT INTO public.nominations (your_name, your_email, surgeon_name, message)
    VALUES (v_name, v_email, v_surgeon, v_message)
    RETURNING id INTO v_id;
    RETURN v_id;
END;
$$;

-- After saving a nomination the website tries the office email and records the answer
-- here, so the admin page shows which nominations still need a look. It only changes a
-- nomination that is still 'pending' and less than 15 minutes old.
CREATE OR REPLACE FUNCTION public.record_nomination_email(p_id UUID, p_status TEXT)
RETURNS VOID
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF p_status IS NULL OR p_status NOT IN ('sent', 'failed', 'not_set_up') THEN
        RAISE EXCEPTION 'invalid_email_status' USING ERRCODE = '22023';
    END IF;
    UPDATE public.nominations
    SET email_status = p_status
    WHERE id = p_id
      AND email_status = 'pending'
      AND created_at > NOW() - INTERVAL '15 minutes';
END;
$$;

-- ============================================================================
-- 5. Admin functions (each checks is_site_admin())
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_list_videos()
RETURNS TABLE (
    id              UUID,
    youtube_id      TEXT,
    title           TEXT,
    summary         TEXT,
    thumbnail_url   TEXT,
    episode_number  SMALLINT,
    sort_order      INT,
    is_published    BOOLEAN,
    created_at      TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM public.require_site_admin();
    RETURN QUERY
    SELECT v.id, v.youtube_id, v.title, v.summary, v.thumbnail_url, v.episode_number,
           v.sort_order, v.is_published, v.created_at, v.updated_at
    FROM public.site_videos v
    ORDER BY v.sort_order ASC, v.episode_number ASC NULLS LAST, v.created_at ASC;
END;
$$;

-- Adds a video (p_id NULL) or updates one. Returns its id.
CREATE OR REPLACE FUNCTION public.admin_save_video(
    p_id                UUID,
    p_youtube_id        TEXT,
    p_title             TEXT,
    p_summary           TEXT,
    p_thumbnail_url     TEXT,
    p_episode_number    SMALLINT,
    p_sort_order        INT,
    p_is_published      BOOLEAN
)
RETURNS UUID
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id UUID;
BEGIN
    PERFORM public.require_site_admin();
    IF p_id IS NULL THEN
        INSERT INTO public.site_videos (youtube_id, title, summary, thumbnail_url, episode_number, sort_order, is_published)
        VALUES (trim(p_youtube_id), trim(p_title), COALESCE(trim(p_summary), ''), NULLIF(trim(p_thumbnail_url), ''),
                p_episode_number, COALESCE(p_sort_order, 0), COALESCE(p_is_published, TRUE))
        RETURNING id INTO v_id;
    ELSE
        UPDATE public.site_videos SET
            youtube_id = trim(p_youtube_id),
            title = trim(p_title),
            summary = COALESCE(trim(p_summary), ''),
            thumbnail_url = NULLIF(trim(p_thumbnail_url), ''),
            episode_number = p_episode_number,
            sort_order = COALESCE(p_sort_order, 0),
            is_published = COALESCE(p_is_published, TRUE),
            updated_at = NOW()
        WHERE id = p_id
        RETURNING id INTO v_id;
        IF v_id IS NULL THEN
            RAISE EXCEPTION 'video_not_found' USING ERRCODE = 'P0002';
        END IF;
    END IF;
    RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_video(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM public.require_site_admin();
    DELETE FROM public.site_videos WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_evidence()
RETURNS TABLE (
    id              UUID,
    item_type       TEXT,
    title           TEXT,
    summary         TEXT,
    source          TEXT,
    source_url      TEXT,
    published_on    DATE,
    is_published    BOOLEAN,
    created_at      TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM public.require_site_admin();
    RETURN QUERY
    SELECT e.id, e.item_type, e.title, e.summary, e.source, e.source_url, e.published_on,
           e.is_published, e.created_at, e.updated_at
    FROM public.evidence_items e
    ORDER BY e.published_on DESC, e.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_save_evidence(
    p_id            UUID,
    p_item_type     TEXT,
    p_title         TEXT,
    p_summary       TEXT,
    p_source        TEXT,
    p_source_url    TEXT,
    p_published_on  DATE,
    p_is_published  BOOLEAN
)
RETURNS UUID
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id UUID;
BEGIN
    PERFORM public.require_site_admin();
    IF p_id IS NULL THEN
        INSERT INTO public.evidence_items (item_type, title, summary, source, source_url, published_on, is_published)
        VALUES (p_item_type, trim(p_title), trim(p_summary), trim(p_source), NULLIF(trim(p_source_url), ''),
                p_published_on, COALESCE(p_is_published, TRUE))
        RETURNING id INTO v_id;
    ELSE
        UPDATE public.evidence_items SET
            item_type = p_item_type,
            title = trim(p_title),
            summary = trim(p_summary),
            source = trim(p_source),
            source_url = NULLIF(trim(p_source_url), ''),
            published_on = p_published_on,
            is_published = COALESCE(p_is_published, TRUE),
            updated_at = NOW()
        WHERE id = p_id
        RETURNING id INTO v_id;
        IF v_id IS NULL THEN
            RAISE EXCEPTION 'evidence_not_found' USING ERRCODE = 'P0002';
        END IF;
    END IF;
    RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_evidence(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM public.require_site_admin();
    DELETE FROM public.evidence_items WHERE id = p_id;
END;
$$;

-- Dropped first because its columns changed (email_status added); the grants for it are
-- made again in section 6.
DROP FUNCTION IF EXISTS public.admin_list_nominations(INT);
CREATE FUNCTION public.admin_list_nominations(p_limit INT DEFAULT 200)
RETURNS TABLE (
    id              UUID,
    created_at      TIMESTAMPTZ,
    your_name       TEXT,
    your_email      TEXT,
    surgeon_name    TEXT,
    message         TEXT,
    email_status    TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM public.require_site_admin();
    RETURN QUERY
    SELECT n.id, n.created_at, n.your_name, n.your_email, n.surgeon_name, n.message, n.email_status
    FROM public.nominations n
    ORDER BY n.created_at DESC
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 200), 1), 1000);
END;
$$;

-- The yearly data screen: recent runs, the run the staging tables hold, and when that
-- run is staged (loaded, not yet live), the comparison of its counts with the live ones.
CREATE OR REPLACE FUNCTION public.admin_refresh_status()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, etl_staging, pg_temp
AS $$
DECLARE
    v_runs          JSONB;
    v_staging_run   UUID;
    v_staged_status TEXT;
    v_live_run      UUID;
    v_comparison    JSONB;
BEGIN
    PERFORM public.require_site_admin();

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'run_id', r.run_id,
        'status', r.status,
        'started_at', r.started_at,
        'completed_at', r.completed_at,
        'published_at', r.published_at,
        'years_included', to_jsonb(r.years_included),
        'notes', r.notes
    ) ORDER BY r.started_at DESC), '[]'::jsonb)
    INTO v_runs
    FROM (SELECT * FROM public.etl_runs ORDER BY started_at DESC LIMIT 10) r;

    SELECT run_id INTO v_live_run
    FROM public.etl_runs WHERE status = 'published'
    ORDER BY published_at DESC NULLS LAST LIMIT 1;

    SELECT s.run_id INTO v_staging_run FROM etl_staging.staging_state s WHERE s.id = 1;
    IF v_staging_run IS NOT NULL THEN
        SELECT status INTO v_staged_status FROM public.etl_runs WHERE run_id = v_staging_run;
    END IF;

    IF v_staged_status = 'staged' THEN
        v_comparison := public.compute_staging_comparison();
    END IF;

    RETURN jsonb_build_object(
        'runs', v_runs,
        'live_run_id', v_live_run,
        'staging_run_id', v_staging_run,
        'staged_run_id', CASE WHEN v_staged_status = 'staged' THEN v_staging_run END,
        'comparison', v_comparison
    );
END;
$$;

-- Publish: makes the staged run live. publish_etl_run() refuses a run that is not the
-- one the staging tables hold, an empty year, or a year that would disappear.
CREATE OR REPLACE FUNCTION public.admin_publish_run(p_run_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, etl_staging, pg_temp
AS $$
BEGIN
    PERFORM public.require_site_admin();
    RETURN public.publish_etl_run(p_run_id, FALSE);
END;
$$;

-- ============================================================================
-- 6. Who may call what
-- ============================================================================
-- Functions are executable by PUBLIC by default, and Supabase also grants EXECUTE on
-- new functions to anon and authenticated: take it away first, then grant exactly.
REVOKE ALL ON FUNCTION public.is_site_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.require_site_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.search_tab2_surgeons(TEXT, DOUBLE PRECISION, TEXT, BOOLEAN, INT, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_site_videos() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_evidence_items() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_data_coverage() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_nomination(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_nomination_email(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.zip_is_known(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_region_years(JSONB, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_videos() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_save_video(UUID, TEXT, TEXT, TEXT, TEXT, SMALLINT, INT, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_video(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_evidence() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_save_evidence(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_evidence(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_nominations(INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_refresh_status() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_publish_run(UUID) FROM PUBLIC;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
       AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN

        REVOKE ALL ON FUNCTION public.require_site_admin() FROM anon, authenticated;
        REVOKE ALL ON FUNCTION public.admin_list_videos() FROM anon;
        REVOKE ALL ON FUNCTION public.admin_save_video(UUID, TEXT, TEXT, TEXT, TEXT, SMALLINT, INT, BOOLEAN) FROM anon;
        REVOKE ALL ON FUNCTION public.admin_delete_video(UUID) FROM anon;
        REVOKE ALL ON FUNCTION public.admin_list_evidence() FROM anon;
        REVOKE ALL ON FUNCTION public.admin_save_evidence(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, BOOLEAN) FROM anon;
        REVOKE ALL ON FUNCTION public.admin_delete_evidence(UUID) FROM anon;
        REVOKE ALL ON FUNCTION public.admin_list_nominations(INT) FROM anon;
        REVOKE ALL ON FUNCTION public.admin_refresh_status() FROM anon;
        REVOKE ALL ON FUNCTION public.admin_publish_run(UUID) FROM anon;
        REVOKE ALL ON FUNCTION public.is_site_admin() FROM anon;

        -- Visitors
        GRANT EXECUTE ON FUNCTION public.search_tab2_surgeons(TEXT, DOUBLE PRECISION, TEXT, BOOLEAN, INT, INT) TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.list_site_videos() TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.list_evidence_items() TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.get_data_coverage() TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.submit_nomination(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.record_nomination_email(UUID, TEXT) TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.zip_is_known(TEXT) TO anon, authenticated;
        GRANT EXECUTE ON FUNCTION public.get_region_years(JSONB, TEXT) TO anon, authenticated;

        -- Signed-in accounts; each function refuses anyone not in site_admins
        GRANT EXECUTE ON FUNCTION public.is_site_admin() TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_list_videos() TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_save_video(UUID, TEXT, TEXT, TEXT, TEXT, SMALLINT, INT, BOOLEAN) TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_delete_video(UUID) TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_list_evidence() TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_save_evidence(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, BOOLEAN) TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_delete_evidence(UUID) TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_list_nominations(INT) TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_refresh_status() TO authenticated;
        GRANT EXECUTE ON FUNCTION public.admin_publish_run(UUID) TO authenticated;
    END IF;
END
$$;
