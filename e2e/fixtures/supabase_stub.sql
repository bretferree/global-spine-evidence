-- ============================================================================
-- Local test database only: stand-ins for what Supabase provides
-- ============================================================================
-- NEVER run this on the Supabase project. Supabase already has these roles and the
-- auth schema; this file lets a plain local PostgreSQL behave the same way for the
-- website's tests.
--
-- Local setup, in this order (psql -v ON_ERROR_STOP=1 -f <file>):
--   1. e2e/fixtures/supabase_stub.sql   (roles and auth.uid())
--   2. sql/001_schema.sql
--   3. sql/002_views_and_functions.sql
--   4. sql/004_site.sql
--   5. e2e/fixtures/supabase_stub.sql   (again: adds the test administrator)
-- Steps 2 and 3 run again after the roles exist so that their grants to anon and
-- authenticated are made, as on Supabase.
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        CREATE ROLE anon NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        CREATE ROLE authenticated NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
        CREATE ROLE service_role NOLOGIN BYPASSRLS;
    END IF;
END
$$;

CREATE SCHEMA IF NOT EXISTS auth;

-- Same behaviour as Supabase's auth.uid(): the JWT subject of the request, or NULL.
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
    SELECT COALESCE(
        NULLIF(current_setting('request.jwt.claim.sub', TRUE), ''),
        NULLIF(current_setting('request.jwt.claims', TRUE), '')::jsonb ->> 'sub'
    )::uuid;
$$;

GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- The local test administrator (LOCAL_ADMIN_TEST_USER_ID in the website's tests).
DO $$
BEGIN
    IF to_regclass('public.site_admins') IS NOT NULL THEN
        INSERT INTO public.site_admins (user_id, note)
        VALUES ('00000000-0000-4000-8000-00000000a001', 'local test administrator')
        ON CONFLICT (user_id) DO NOTHING;
    END IF;
END
$$;
