-- Whether Google vouches for an identity's email (the linking check of
-- 20261217222600_google_sign_in.sql): "email_verified" must be the JSON value true, as the login
-- service writes it, and as the deletion check of 20261218020000 asks. Before, the text was cast to a
-- boolean, which also took the strings "true", "yes", "on", "1" and "t", and raised an error on any
-- other string. (After the security review of 18 December. The login service always writes a real
-- true or false, so nothing it writes is treated differently.)
create or replace function private.google_vouches_for_email(data jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(data -> 'email_verified' = 'true'::jsonb, false)
     and (pg_catalog.lower(data ->> 'email') like '%@gmail.com'
          or pg_catalog.lower(data ->> 'email') like '%@googlemail.com'
          or coalesce(data -> 'custom_claims' ->> 'hd', '') <> '');
$$;

-- "create or replace" keeps the function's grants (none); said again so this file stands alone.
revoke all on function private.google_vouches_for_email(jsonb) from public, anon, authenticated, service_role;
