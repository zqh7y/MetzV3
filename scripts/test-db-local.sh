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
end $$;
create schema extensions;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
create function auth.role() returns text language sql stable as
  $f$ select nullif(current_setting('request.jwt.claim.role', true), '') $f$;
grant usage on schema public, auth, extensions to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;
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
  psql_db -f "$f" >/dev/null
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
