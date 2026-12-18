-- The terms changed on 18 December 2026: they now say the app shows Google Maps and that its use is
-- under Google's own terms and privacy policy (the Google Maps Platform Terms of Service, 3.2.2(a)(i),
-- require it of every app that uses Google's map). The version a new account must accept moves to
-- that date, as the app's TERMS_VERSION does (src/features/account/rules.ts;
-- __tests__/features/account/terms-version-test.ts keeps the two and the documents' date together).
-- Accounts made before keep the version they accepted. No other change: the function stays private,
-- called only by create_my_account() as its owner.
create or replace function private.current_terms_version()
returns text
language sql
immutable
set search_path = ''
as $$ select '2026-12-18' $$;

revoke all on function private.current_terms_version() from public, anon, authenticated, service_role;
