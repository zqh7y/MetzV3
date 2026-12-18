#!/usr/bin/env bash
# Runs the database tests without Docker, against a plain local Postgres with pgTAP installed.
# It creates a throwaway database shaped like Supabase (its roles, an `auth` schema with
# auth.uid(), and an `extensions` schema), applies every migration in order, then runs every
# test in supabase/tests/database.
#
# Prefer `npx supabase start && npx supabase test db`, which uses the real Supabase stack. This is
# the fallback for machines without Docker. The stand-ins are simpler than the real thing, so a
# pass here is a good sign, not a guarantee. It runs on whatever Postgres version is installed,
# while Supabase runs 17 (supabase/config.jsonc). The roles it creates (anon, authenticated,
# service_role) are cluster-wide and are left in place for the next run.
#
# Usage: scripts/test-db-local.sh   (PGHOST/PGUSER etc. pick the server; default: local socket, postgres)
set -euo pipefail
cd "$(dirname "$0")/.."
DB="metz_test_$$"
export PGUSER="${PGUSER:-postgres}"
psql_db() { psql -X -q -v ON_ERROR_STOP=1 -d "$DB" "$@"; }

cleanup() { dropdb --if-exists "$DB" >/dev/null 2>&1 || true; }
trap cleanup EXIT
createdb "$DB"

psql_db <<'SQL'
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin noinherit; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin noinherit bypassrls; end if;
  if not exists (select from pg_roles where rolname = 'supabase_auth_admin') then create role supabase_auth_admin nologin noinherit; end if;
end $$;
create schema extensions;
create schema auth;
create table auth.users (
  id uuid primary key, email varchar(255), email_confirmed_at timestamptz, phone_confirmed_at timestamptz,
  created_at timestamptz default now(), encrypted_password varchar(255),
  raw_app_meta_data jsonb, raw_user_meta_data jsonb
);
-- The sign-in methods of each user (email, google), with what the provider said about them.
create table auth.identities (
  id uuid primary key default gen_random_uuid(), provider_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade, identity_data jsonb not null,
  provider text not null, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz,
  email text generated always as (lower(identity_data ->> 'email')) stored,
  unique (provider_id, provider)
);
create table auth.sessions (
  id uuid primary key, user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz default now(), refreshed_at timestamp, user_agent text, ip inet
);
-- Like the real one: no foreign key to auth.users, so nothing deletes its rows with a user.
create table auth.audit_log_entries (
  instance_id uuid, id uuid primary key, payload json, created_at timestamptz,
  ip_address varchar(64) not null default ''
);
-- Read the claims the way Supabase's own functions do: one claim, or the whole token as JSON.
create function auth.jwt() returns jsonb language sql stable as
  $f$ select coalesce(nullif(current_setting('request.jwt.claim', true), ''),
                      nullif(current_setting('request.jwt.claims', true), ''))::jsonb $f$;
create function auth.uid() returns uuid language sql stable as
  $f$ select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $f$;
create function auth.role() returns text language sql stable as
  $f$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
                      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')) $f$;
grant usage on schema public, auth, extensions to anon, authenticated, service_role;
-- The login service's own role, which owns and writes the auth tables on the real stack.
grant usage on schema auth to supabase_auth_admin;
grant all on all tables in schema auth to supabase_auth_admin;
grant execute on function auth.uid(), auth.role(), auth.jwt() to anon, authenticated, service_role;
-- pg_cron needs to be loaded when the server starts, so a plain Postgres rarely has it working. A
-- stand-in that records scheduled jobs in cron.job, as the real one does; the migrations' `create
-- extension pg_cron` lines are skipped below.
create schema cron;
create table cron.job (jobid bigserial primary key, schedule text, command text, jobname text,
                       username text default current_user);
create function cron.schedule(job_name text, schedule text, command text) returns bigint
  language sql as $f$ insert into cron.job (jobname, schedule, command)
                      values (job_name, schedule, command) returning jobid $f$;
-- Supabase's own default: new objects in public are granted to the Data API roles. The
-- secure_defaults migration must undo this, so the stand-in has to do it too.
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;
SQL
psql -X -q -d postgres -c "alter database \"$DB\" set search_path = \"\$user\", public, extensions" >/dev/null

shopt -s nullglob
for f in supabase/migrations/*.sql; do
  echo "migration: $f"
  sed -E 's/^create extension if not exists pg_cron[^;]*;/-- (pg_cron stand-in, see above)/' "$f" | psql_db >/dev/null
done
# pgTAP goes in after the migrations, as `supabase test db` does, so its functions get the same
# default privileges (none for anon or authenticated) that the tests meet on the real stack.
psql_db -c "create extension if not exists pgtap with schema extensions" >/dev/null

failed=0
for f in supabase/tests/database/*.sql; do
  out="$(psql_db -t -A -f "$f" 2>&1)" || failed=1
  echo "$out" | sed "s|^|  |"
  if grep -qE '^not ok|Looks like|ERROR' <<<"$out"; then failed=1; fi
  if ! grep -qE '^1\.\.[0-9]+' <<<"$out"; then failed=1; fi
done
if [ "$failed" -ne 0 ]; then echo "database tests FAILED"; exit 1; fi
echo "database tests passed"
