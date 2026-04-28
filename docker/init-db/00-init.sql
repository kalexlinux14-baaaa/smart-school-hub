-- Bootstrap roles & schemas yang dibutuhkan stack Supabase self-hosted
-- Dieksekusi otomatis sekali oleh Postgres saat first-init.

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Roles
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN NOINHERIT BYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticator') THEN
    EXECUTE format('CREATE ROLE authenticator NOINHERIT LOGIN PASSWORD %L', current_setting('POSTGRES_PASSWORD', true));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_auth_admin') THEN
    EXECUTE format('CREATE ROLE supabase_auth_admin LOGIN CREATEROLE PASSWORD %L', current_setting('POSTGRES_PASSWORD', true));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_storage_admin') THEN
    EXECUTE format('CREATE ROLE supabase_storage_admin LOGIN CREATEROLE PASSWORD %L', current_setting('POSTGRES_PASSWORD', true));
  END IF;
EXCEPTION WHEN others THEN
  -- fallback: tetapkan password manual via env
  NULL;
END$$;

-- Pastikan password (karena current_setting bisa null)
ALTER ROLE authenticator           WITH LOGIN PASSWORD :'POSTGRES_PASSWORD';
ALTER ROLE supabase_auth_admin     WITH LOGIN PASSWORD :'POSTGRES_PASSWORD';
ALTER ROLE supabase_storage_admin  WITH LOGIN PASSWORD :'POSTGRES_PASSWORD';

GRANT anon, authenticated, service_role TO authenticator;

-- Schemas
CREATE SCHEMA IF NOT EXISTS auth     AUTHORIZATION supabase_auth_admin;
CREATE SCHEMA IF NOT EXISTS storage  AUTHORIZATION supabase_storage_admin;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES    TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
