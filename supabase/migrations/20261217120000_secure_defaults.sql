-- Deny by default.
--
-- Supabase normally grants every new table, sequence and function in `public` to the Data API
-- roles (anon, authenticated, service_role), and Postgres lets PUBLIC execute every new function.
-- After this migration nothing new is reachable until a migration grants it, in the same migration
-- as the row level security policies that protect it.
-- https://supabase.com/docs/guides/database/hardening-data-api

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;

-- Postgres grants EXECUTE on new functions to PUBLIC through a global default, which a
-- schema-limited revoke can't remove. This covers functions that postgres creates in any schema,
-- so grant EXECUTE on each function to exactly the roles that need it. That includes helper
-- functions that row level security policies call (a policy fails with "permission denied for
-- function" when the role can't execute its helper). Functions of an extension that a migration
-- installs may be affected too, depending on which role ends up owning them: check their grants.
alter default privileges for role postgres
  revoke execute on functions from public;
