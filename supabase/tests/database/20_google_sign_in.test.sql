-- Tests for 20261217222600_google_sign_in.sql: what the login service may keep of what Google sends,
-- the first password of an account made with Google, when a sign-in method may be added to an
-- existing account, the name in the login service's audit log, and deleting an account after a Google
-- sign-in.
begin;
create extension if not exists pgtap with schema extensions;
-- pgTAP is installed after the migrations, so let anon and authenticated call its functions (only
-- where they can't yet). Rolled back with the test.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    join pg_depend d on d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
    join pg_extension e on e.oid = d.refobjid and e.extname = 'pgtap'
    where not has_function_privilege('anon', p.oid, 'execute')
       or not has_function_privilege('authenticated', p.oid, 'execute')
  loop
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop;
end $$;
select plan(71);

create function pg_temp.act_as(who uuid, amr jsonb default '[]'::jsonb, session uuid default null)
returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    jsonb_build_object('sub', who, 'role', 'authenticated', 'amr', amr,
                       'session_id', coalesce(session, who))::text, true);
end $$;
-- An `amr` claim: each way the person signed in in this session, and how many seconds ago.
create function pg_temp.signed_in(methods text[], seconds_ago int[]) returns jsonb
language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'method', m, 'timestamp', extract(epoch from now())::bigint - s)), '[]'::jsonb)
  from unnest(methods, seconds_ago) as t(m, s)
$$;
-- The hint of the error a statement raises (the app reads only the hint), or null.
create function pg_temp.hint_of(statement text) returns text
language plpgsql as $$
declare hint text;
begin
  execute statement;
  return null;
exception when others then
  get stacked diagnostics hint = pg_exception_hint;
  return hint;
end $$;
grant execute on function pg_temp.act_as(uuid, jsonb, uuid), pg_temp.signed_in(text[], int[]),
  pg_temp.hint_of(text) to anon, authenticated;

-- The keys the login service may keep.
create function pg_temp.kept_keys(data jsonb) returns text[]
language sql as $$ select coalesce(array_agg(k order by k), '{}') from jsonb_object_keys(data) k $$;

-- What Google sends about a person, as Supabase Auth would store it.
create temp table google as
  select jsonb_build_object(
    'iss', 'https://accounts.google.com', 'sub', '109876543210', 'provider_id', '109876543210',
    'email', 'g@example.test', 'email_verified', true, 'phone_verified', false,
    'name', 'Gal Example', 'full_name', 'Gal Example', 'given_name', 'Gal', 'family_name', 'Example',
    'picture', 'https://example.test/g.png', 'avatar_url', 'https://example.test/g.png',
    'custom_claims', jsonb_build_object('hd', 'example.test')) as data;

-- ── The triggers and who may call their functions ──────────────────────────────────────────────
select has_trigger('auth', 'identities', 'keep_minimum_identity_data',
                   'auth.identities keeps only the minimum of a provider''s data');
select has_trigger('auth', 'users', 'keep_minimum_user_metadata',
                   'auth.users keeps only the minimum of a provider''s data');
select has_trigger('auth', 'users', 'refuse_first_password_without_email_identity',
                   'auth.users refuses a first password without an email identity');
select has_trigger('auth', 'identities', 'check_added_sign_in_method',
                   'auth.identities checks a sign-in method added to an existing account');
select has_trigger('auth', 'audit_log_entries', 'drop_name_from_sign_in_record',
                   'auth.audit_log_entries drops the person''s name');
select is_empty(
  $$ select p.oid::regprocedure, r
     from pg_proc p
     cross join unnest(array['public', 'anon', 'authenticated', 'service_role']) r
     where p.oid in ('private.minimum_identity_data(jsonb)'::regprocedure,
                     'private.keep_minimum_identity_data()'::regprocedure,
                     'private.keep_minimum_user_metadata()'::regprocedure,
                     'private.refuse_first_password_without_email_identity()'::regprocedure,
                     'private.google_vouches_for_email(jsonb)'::regprocedure,
                     'private.check_added_sign_in_method()'::regprocedure,
                     'private.drop_name_from_sign_in_record()'::regprocedure)
       and (case when r = 'public' then exists (
              select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
              where a.grantee = 0 and a.privilege_type = 'EXECUTE')
            else has_function_privilege(r, p.oid, 'execute') end) $$,
  'nobody can call the new private functions');
select ok(
  (select bool_and(p.prosecdef and p.proconfig @> array['search_path=""'])
   from pg_proc p
   where p.oid in ('private.keep_minimum_identity_data()'::regprocedure,
                   'private.keep_minimum_user_metadata()'::regprocedure,
                   'private.refuse_first_password_without_email_identity()'::regprocedure,
                   'private.check_added_sign_in_method()'::regprocedure,
                   'private.drop_name_from_sign_in_record()'::regprocedure)),
  'the trigger functions are security definer with an empty search_path');

-- Google vouches for an email only when "email_verified" is the JSON value true, as the login
-- service writes it.
select ok(private.google_vouches_for_email('{"email": "a@gmail.com", "email_verified": true}'),
          'a verified Gmail address is vouched for');
select ok(not private.google_vouches_for_email('{"email": "a@gmail.com", "email_verified": "true"}')
          and not private.google_vouches_for_email('{"email": "a@gmail.com", "email_verified": "yes"}')
          and not private.google_vouches_for_email('{"email": "a@gmail.com", "email_verified": "maybe"}'),
          '"email_verified" written as text never counts, and never raises an error');

-- ── A first Google sign-in ─────────────────────────────────────────────────────────────────────
-- Written here as postgres: the login service's own role (supabase_auth_admin) can't be taken on in
-- a test. The triggers fire whoever writes; a sign-in through the real login service was checked
-- against the local stack (docs/project/status.md).
delete from auth.users;
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password,
                        raw_app_meta_data, raw_user_meta_data)
select '00000000-0000-0000-0000-0000000000a1', 'g@example.test', now(), now(), '',
       '{"provider": "google", "providers": ["google"]}', data from google;
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '109876543210', '00000000-0000-0000-0000-0000000000a1', data, 'google', now(), now()
from google;

select is(pg_temp.kept_keys((select raw_user_meta_data from auth.users
                             where id = '00000000-0000-0000-0000-0000000000a1')),
          array['email', 'email_verified', 'iss', 'phone_verified', 'provider_id', 'sub'],
          'a new user keeps only who Google says they are and the email');
select is(pg_temp.kept_keys((select identity_data from auth.identities
                             where user_id = '00000000-0000-0000-0000-0000000000a1')),
          array['email', 'email_verified', 'iss', 'phone_verified', 'provider_id', 'sub'],
          'a new Google identity keeps the same');
select is((select raw_user_meta_data ->> 'email' from auth.users
           where id = '00000000-0000-0000-0000-0000000000a1'), 'g@example.test',
          'the kept values are unchanged');
select is((select email from auth.identities where user_id = '00000000-0000-0000-0000-0000000000a1'),
          'g@example.test', 'the identity''s email still works');
select is((select (identity_data -> 'email_verified')::boolean from auth.identities
           where user_id = '00000000-0000-0000-0000-0000000000a1'), true,
          'whether Google verified the email is kept');
select is((select raw_app_meta_data -> 'providers' from auth.users
           where id = '00000000-0000-0000-0000-0000000000a1'), '["google"]'::jsonb,
          'the login service''s own app metadata is untouched');

-- ── A later sign-in: the login service writes what Google sent again ────────────────────────────
update auth.identities set identity_data = (select data from google), last_sign_in_at = now()
where user_id = '00000000-0000-0000-0000-0000000000a1';
update auth.users
set raw_user_meta_data = raw_user_meta_data || jsonb_build_object('name', 'Gal New', 'picture', 'x')
where id = '00000000-0000-0000-0000-0000000000a1';
select is(pg_temp.kept_keys((select identity_data from auth.identities
                             where user_id = '00000000-0000-0000-0000-0000000000a1')),
          array['email', 'email_verified', 'iss', 'phone_verified', 'provider_id', 'sub'],
          'a later sign-in keeps no name or picture in the identity');
select is(pg_temp.kept_keys((select raw_user_meta_data from auth.users
                             where id = '00000000-0000-0000-0000-0000000000a1')),
          array['email', 'email_verified', 'iss', 'phone_verified', 'provider_id', 'sub'],
          'nor in the user''s metadata');
select is((select count(*)::int from auth.users u, google g
           where u.raw_user_meta_data::text like '%Gal%' or u.raw_user_meta_data::text like '%png%'),
          0, 'no user keeps a name or a picture address');
select is((select count(*)::int from auth.identities i
           where i.identity_data::text like '%Gal%' or i.identity_data::text like '%png%'
              or i.identity_data ? 'custom_claims'),
          0, 'no identity keeps a name, a picture address or other claims');

-- Metadata a session sets for itself (supabase.auth.updateUser({ data })) is dropped the same way.
update auth.users set raw_user_meta_data = raw_user_meta_data || '{"note": "anything", "role": "admin"}'
where id = '00000000-0000-0000-0000-0000000000a1';
select ok(not ((select raw_user_meta_data from auth.users
                where id = '00000000-0000-0000-0000-0000000000a1') ?| array['note', 'role']),
          'metadata a user sets for themself is not kept either');
-- Nothing at all is kept as nothing.
update auth.users set raw_user_meta_data = null where id = '00000000-0000-0000-0000-0000000000a1';
select is((select raw_user_meta_data from auth.users where id = '00000000-0000-0000-0000-0000000000a1'),
          '{}'::jsonb, 'empty metadata stays empty');

-- ── A first password: only for an account with an email identity ───────────────────────────────
select throws_ok(
  $$ update auth.users set encrypted_password = '$2a$10$abcdefghijklmnopqrstuv'
     where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '42501', 'This account signs in with Google',
  'an account made with Google cannot be given a password');
select is((select encrypted_password from auth.users where id = '00000000-0000-0000-0000-0000000000a1'),
          '', 'and it still has none');
update auth.users set encrypted_password = null where id = '00000000-0000-0000-0000-0000000000a1';
select throws_ok(
  $$ update auth.users set encrypted_password = '$2a$10$abcdefghijklmnopqrstuv'
     where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '42501', null, 'nor when its empty password is stored as null');
select lives_ok(
  $$ update auth.users set encrypted_password = '' where id = '00000000-0000-0000-0000-0000000000a1' $$,
  'writing an empty password again is not refused');
select lives_ok(
  $$ update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000a1' $$,
  'other changes to an account made with Google still work');

-- An email sign-up (Metz's emailed code): the login service makes an email identity with the user.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000a2', 'e@example.test', now(), now(), '',
        '{"sub": "00000000-0000-0000-0000-0000000000a2", "email": "e@example.test"}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000a2',
        '{"sub": "00000000-0000-0000-0000-0000000000a2", "email": "e@example.test",
          "email_verified": true, "phone_verified": false}', 'email', now(), now());
select lives_ok(
  $$ update auth.users set encrypted_password = '$2a$10$abcdefghijklmnopqrstuv'
     where id = '00000000-0000-0000-0000-0000000000a2' $$,
  'an email sign-up sets its first password');
select lives_ok(
  $$ update auth.users set encrypted_password = '$2a$10$zyxwvutsrqponmlkjihgfe'
     where id = '00000000-0000-0000-0000-0000000000a2' $$,
  'and changes it later');
-- The same person signs in with Google later: the login service links the Google identity. Allowed:
-- the token says "hd", so the address belongs to a Google Workspace organisation, which Google vouches
-- for.
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '209876543210', '00000000-0000-0000-0000-0000000000a2',
       data || '{"sub": "209876543210", "provider_id": "209876543210", "email": "e@example.test"}',
       'google', now(), now()
from google;
select lives_ok(
  $$ update auth.users set encrypted_password = '$2a$10$abcdefghijklmnopqrstuv'
     where id = '00000000-0000-0000-0000-0000000000a2' $$,
  'an email account that also signs in with Google can still change its password');
select is(pg_temp.kept_keys((select identity_data from auth.identities
                             where user_id = '00000000-0000-0000-0000-0000000000a2'
                               and provider = 'google')),
          array['email', 'email_verified', 'iss', 'phone_verified', 'provider_id', 'sub'],
          'a linked Google identity keeps only the minimum too');

-- ── Adding a sign-in method to an existing account ─────────────────────────────────────────────
-- A Google account made with an address Google doesn't host (no "hd", not Gmail): refused.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000a4', 'w@example.test', now(), now(),
        '$2a$10$abcdefghijklmnopqrstuv', '{}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
values ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000a4',
        '{"sub": "00000000-0000-0000-0000-0000000000a4", "email": "w@example.test",
          "email_verified": true}', 'email', now(), now());
select throws_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     select '409876543210', '00000000-0000-0000-0000-0000000000a4',
            (data - 'custom_claims')
              || '{"sub": "409876543210", "provider_id": "409876543210", "email": "w@example.test"}',
            'google', now(), now()
     from google $$,
  '42501', 'This email already has a Metz account',
  'a Google account with an address Google doesn''t host is not added to an existing account');
select is((select count(*)::int from auth.identities where user_id = '00000000-0000-0000-0000-0000000000a4'),
          1, 'so the account keeps only its email sign-in');
-- A Gmail address (any capitals): Google hosts it, so it is added.
update auth.users set email = 'w@gmail.com' where id = '00000000-0000-0000-0000-0000000000a4';
select lives_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     select '409876543210', '00000000-0000-0000-0000-0000000000a4',
            (data - 'custom_claims')
              || '{"sub": "409876543210", "provider_id": "409876543210", "email": "W@GMail.com"}',
            'google', now(), now()
     from google $$,
  'a Gmail account is added to an existing account');
update auth.users set email = 'w@googlemail.com' where id = '00000000-0000-0000-0000-0000000000a4';
select lives_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     select '509876543210', '00000000-0000-0000-0000-0000000000a4',
            (data - 'custom_claims')
              || '{"sub": "509876543210", "provider_id": "509876543210", "email": "w@googlemail.com"}',
            'google', now(), now()
     from google $$,
  'and a Googlemail one');
-- An address Google says it hasn't confirmed: never added (the login service doesn't ask for that).
select throws_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     select '609876543210', '00000000-0000-0000-0000-0000000000a4',
            data || '{"sub": "609876543210", "provider_id": "609876543210", "email": "w@googlemail.com",
                      "email_verified": false}',
            'google', now(), now()
     from google $$,
  '42501', 'This email already has a Metz account',
  'an address Google hasn''t confirmed is not added, even a Gmail one');
-- Whoever stole a session can ask the login service to add their own Google account
-- ("link_identity"): a Gmail account Google vouches for, but with another email. Refused.
select throws_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     select '619876543210', '00000000-0000-0000-0000-0000000000a4',
            (data - 'custom_claims')
              || '{"sub": "619876543210", "provider_id": "619876543210", "email": "someone.else@gmail.com"}',
            'google', now(), now()
     from google $$,
  '42501', 'This email already has a Metz account',
  'a Google account with another email is not added, even a Gmail one');
-- Any other kind of sign-in, even with the same email: refused.
select throws_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     values ('629876543210', '00000000-0000-0000-0000-0000000000a4',
             '{"sub": "629876543210", "email": "w@googlemail.com", "email_verified": true}',
             'github', now(), now()) $$,
  '42501', 'This email already has a Metz account',
  'another provider is not added');
-- Someone new: their first identity, whatever the address.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000a5', 'n@example.test', now(), now(), '', '{}');
select lives_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     select '709876543210', '00000000-0000-0000-0000-0000000000a5',
            (data - 'custom_claims')
              || '{"sub": "709876543210", "provider_id": "709876543210", "email": "n@example.test"}',
            'google', now(), now()
     from google $$,
  'someone new signs up with Google, whatever the address');
-- Changing the email of an account made with Google would add an email sign-in to it (and with it a
-- way to set a first password): refused.
select throws_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     values ('00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-0000000000a5',
             '{"sub": "00000000-0000-0000-0000-0000000000a5", "email": "n@example.test",
               "email_verified": true}', 'email', now(), now()) $$,
  '42501', 'This email already has a Metz account',
  'an email sign-in is not added to an account made with Google');
-- A sign-up nobody finished (a stranger asked for a code for this address and never typed it): the
-- owner of the address can still sign in with Google, whatever the address; the login service then
-- removes the unconfirmed email sign-in.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000a6', 'u@example.test', null, now(), '', '{}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
values ('00000000-0000-0000-0000-0000000000a6', '00000000-0000-0000-0000-0000000000a6',
        '{"sub": "00000000-0000-0000-0000-0000000000a6", "email": "u@example.test",
          "email_verified": false}', 'email', now(), now());
select lives_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     select '809876543210', '00000000-0000-0000-0000-0000000000a6',
            (data - 'custom_claims')
              || '{"sub": "809876543210", "provider_id": "809876543210", "email": "u@example.test"}',
            'google', now(), now()
     from google $$,
  'a Google account is added to a sign-up nobody confirmed');
-- An account confirmed by its phone counts as confirmed, even with no confirmed email.
update auth.users set phone_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000a6';
select throws_ok(
  $$ insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
     select '819876543210', '00000000-0000-0000-0000-0000000000a6',
            (data - 'custom_claims')
              || '{"sub": "819876543210", "provider_id": "819876543210", "email": "u@example.test"}',
            'google', now(), now()
     from google $$,
  '42501', 'This email already has a Metz account',
  'an account confirmed by phone is checked like any confirmed one');

-- ── The login service's audit log keeps no name ────────────────────────────────────────────────
insert into auth.audit_log_entries (id, payload, created_at, ip_address)
values ('00000000-0000-0000-0000-00000000aa01',
        '{"action": "login", "actor_id": "00000000-0000-0000-0000-0000000000a1",
          "actor_name": "Gal Example", "actor_username": "g@example.test", "actor_via_sso": false,
          "log_type": "account", "traits": {"provider": "google"}}', now(), '');
select ok(not ((select payload::jsonb from auth.audit_log_entries
                where id = '00000000-0000-0000-0000-00000000aa01') ? 'actor_name'),
          'a new row of the audit log keeps no name');
select is((select payload::jsonb from auth.audit_log_entries
           where id = '00000000-0000-0000-0000-00000000aa01'),
          '{"action": "login", "actor_id": "00000000-0000-0000-0000-0000000000a1",
            "actor_username": "g@example.test", "actor_via_sso": false, "log_type": "account",
            "traits": {"provider": "google"}}'::jsonb,
          'and keeps the rest as it was');
update auth.audit_log_entries
set payload = (payload::jsonb || '{"actor_name": "Gal Example"}')::json
where id = '00000000-0000-0000-0000-00000000aa01';
select ok(not ((select payload::jsonb from auth.audit_log_entries
                where id = '00000000-0000-0000-0000-00000000aa01') ? 'actor_name'),
          'nor a row changed later');

-- An email account whose password was removed (by an admin) can be given one again.
update auth.users set encrypted_password = '' where id = '00000000-0000-0000-0000-0000000000a2';
select lives_ok(
  $$ update auth.users set encrypted_password = '$2a$10$abcdefghijklmnopqrstuv'
     where id = '00000000-0000-0000-0000-0000000000a2' $$,
  'an account with an email identity may get a first password');

-- An account with a password and no email identity (made by an admin, say) can still change it:
-- only a first password is refused.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000a3', 'p@example.test', now(), now(),
        '$2a$10$abcdefghijklmnopqrstuv', '{}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '309876543210', '00000000-0000-0000-0000-0000000000a3',
       data || '{"sub": "309876543210", "provider_id": "309876543210", "email": "p@example.test"}',
       'google', now(), now()
from google;
select lives_ok(
  $$ update auth.users set encrypted_password = '$2a$10$zyxwvutsrqponmlkjihgfe'
     where id = '00000000-0000-0000-0000-0000000000a3' $$,
  'a password that already exists can be changed without an email identity');

-- ── Deleting after a Google sign-in ─────────────────────────────────────────────────────────────
insert into auth.sessions (id, user_id)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1');
insert into public.accounts (id, display_name, terms_version)
values ('00000000-0000-0000-0000-0000000000a1', 'Gal', private.current_terms_version());

select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'deleting needs a recent sign-in');
select is(pg_temp.hint_of('select public.delete_my_account()'), 'reauthenticate',
          'with the hint the app reads to ask for a sign-in');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1',
                      pg_temp.signed_in(array['oauth'], array[301]));
select throws_ok($$ select public.delete_my_account() $$, '42501', null,
                 'a Google sign-in more than 5 minutes ago is not enough');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1',
                      pg_temp.signed_in(array['otp'], array[5]));
select throws_ok($$ select public.delete_my_account() $$, '42501', null,
                 'an emailed code is not enough');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1',
                      pg_temp.signed_in(array['oauth', 'otp', 'totp'], array[400, 5, 5]));
select throws_ok($$ select public.delete_my_account() $$, '42501', null,
                 'nor a recent code with an old Google sign-in');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1',
                      pg_temp.signed_in(array['oauth'], array[60]),
                      '00000000-0000-0000-0000-0000000000ff');
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Signed out',
                 'an ended session cannot delete, even after a recent Google sign-in');
reset role;
-- Only the proof that matches how the account was made counts, so a stolen session still can't
-- delete it if the triggers that stop it adding a sign-in method ever stop running.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1',
                      pg_temp.signed_in(array['password'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'a password sign-in does not delete an account made with Google');
reset role;
insert into auth.sessions (id, user_id)
values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000a2');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a2',
                      pg_temp.signed_in(array['oauth'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'a Google sign-in does not delete an account made with an email, even one Google was added to');
reset role;
-- A second Google account with another email on an account made with Google. The linking check
-- refuses it once the email is confirmed, so it is added while the email isn't: as if that check
-- had stopped running.
update auth.users set email_confirmed_at = null where id = '00000000-0000-0000-0000-0000000000a1';
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '609876543210', '00000000-0000-0000-0000-0000000000a1',
       data || '{"sub": "609876543210", "provider_id": "609876543210", "email": "thief@gmail.com"}',
       'google', now(), now()
from google;
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1',
                      pg_temp.signed_in(array['oauth'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'a Google sign-in does not delete an account that also has a Google account with another email');
reset role;
delete from auth.identities where provider_id = '609876543210';
-- A second Google account with the account's own email, which the linking check lets in (a Google
-- Workspace that re-made the person): the account can still be deleted with Google, below.
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '879876543210', '00000000-0000-0000-0000-0000000000a1',
       data || '{"sub": "879876543210", "provider_id": "879876543210"}', 'google', now(), now()
from google;
select is((select count(*)::int from public.accounts where id = '00000000-0000-0000-0000-0000000000a1'),
          1, 'so far nothing was deleted');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1',
                      pg_temp.signed_in(array['otp', 'oauth'], array[5, 60]));
select lives_ok($$ select public.delete_my_account() $$,
                'a Google sign-in within 5 minutes deletes the account');
reset role;
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-0000000000a1'), 0,
          'the Auth user is deleted');
select is((select count(*)::int from auth.identities where user_id = '00000000-0000-0000-0000-0000000000a1'),
          0, 'with both its Google identities');
select is((select count(*)::int from public.accounts where id = '00000000-0000-0000-0000-0000000000a1'), 0,
          'and its account');
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-0000000000a2'), 1,
          'the other user is not deleted');

-- ── How the account was made: its first sign-in method ─────────────────────────────────────────
-- C5 was made with Google; an email sign-in was added an hour later (only possible if the triggers
-- stopped running: here, while its email isn't confirmed). It counts neither as made with an email
-- nor as only its own Google.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000c5', 'g5@example.test', null, now() - interval '1 hour',
        '', '{}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '559876543210', '00000000-0000-0000-0000-0000000000c5',
       data || '{"sub": "559876543210", "provider_id": "559876543210", "email": "g5@example.test"}',
       'google', now() - interval '1 hour', now() - interval '1 hour'
from google;
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
values ('00000000-0000-0000-0000-0000000000c5', '00000000-0000-0000-0000-0000000000c5',
        '{"sub": "00000000-0000-0000-0000-0000000000c5", "email": "g5@example.test"}', 'email',
        now(), now());
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000c5';
insert into auth.sessions (id, user_id)
values ('00000000-0000-0000-0000-0000000000c5', '00000000-0000-0000-0000-0000000000c5');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c5',
                      pg_temp.signed_in(array['password'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'a password does not delete an account made with Google, even with an email sign-in added later');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c5',
                      pg_temp.signed_in(array['oauth'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'nor does Google, once it has a sign-in method other than its own Google');
reset role;
-- C6 was made with Google, and Google now gives its Google account another email (an admin renamed
-- it: the login service updates only the sign-in method's copy of the email). Its one Google
-- sign-in still deletes it.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000c6', 'g6@example.test', null, now() - interval '1 hour', '', '{}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '569876543210', '00000000-0000-0000-0000-0000000000c6',
       data || '{"sub": "569876543210", "provider_id": "569876543210", "email": "renamed6@example.test"}',
       'google', now() - interval '1 hour', now()
from google;
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000c6';
insert into auth.sessions (id, user_id) values ('00000000-0000-0000-0000-0000000000c6', '00000000-0000-0000-0000-0000000000c6');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c6', pg_temp.signed_in(array['oauth'], array[60]));
select lives_ok($$ select public.delete_my_account() $$,
                'a Google sign-in deletes an account made with Google whose one Google account has a new email');
reset role;
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-0000000000c6'), 0, 'and it is deleted');
-- C7 was made with Google, and a second Google account with no email was added (only possible if
-- the triggers stopped running: here, while its email isn't confirmed). It isn't the account's own.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000c7', 'g7@example.test', null, now() - interval '1 hour', '', '{}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '579876543210', '00000000-0000-0000-0000-0000000000c7',
       data || '{"sub": "579876543210", "provider_id": "579876543210", "email": "g7@example.test"}',
       'google', now() - interval '1 hour', now() - interval '1 hour'
from google;
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '589876543210', '00000000-0000-0000-0000-0000000000c7',
       (data - 'email') || '{"sub": "589876543210", "provider_id": "589876543210"}',
       'google', now(), now()
from google;
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000c7';
insert into auth.sessions (id, user_id) values ('00000000-0000-0000-0000-0000000000c7', '00000000-0000-0000-0000-0000000000c7');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c7', pg_temp.signed_in(array['oauth'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'nor does Google once a Google account with no email was added');
reset role;
-- C8 likewise, with a second Google account that claims the account's email but Google doesn't say
-- it is verified.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000c8', 'g8@example.test', null, now() - interval '1 hour', '', '{}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '599876543210', '00000000-0000-0000-0000-0000000000c8',
       data || '{"sub": "599876543210", "provider_id": "599876543210", "email": "g8@example.test"}',
       'google', now() - interval '1 hour', now() - interval '1 hour'
from google;
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '519876543210', '00000000-0000-0000-0000-0000000000c8',
       data || '{"sub": "519876543210", "provider_id": "519876543210", "email": "g8@example.test",
                 "email_verified": false}',
       'google', now(), now()
from google;
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000c8';
insert into auth.sessions (id, user_id) values ('00000000-0000-0000-0000-0000000000c8', '00000000-0000-0000-0000-0000000000c8');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c8', pg_temp.signed_in(array['oauth'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'nor once a Google account with the same email but not verified was added');
reset role;
-- C9 was made with Google, but its Google sign-in method has no time (the login service always
-- writes one), and an email sign-in was added later: which came first is unknown.
insert into auth.users (id, email, email_confirmed_at, created_at, encrypted_password, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000c9', 'g9@example.test', null, now() - interval '1 hour', '', '{}');
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select '529876543210', '00000000-0000-0000-0000-0000000000c9',
       data || '{"sub": "529876543210", "provider_id": "529876543210", "email": "g9@example.test"}',
       'google', null, null
from google;
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
values ('00000000-0000-0000-0000-0000000000c9', '00000000-0000-0000-0000-0000000000c9',
        '{"sub": "00000000-0000-0000-0000-0000000000c9", "email": "g9@example.test"}', 'email',
        now(), now());
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000c9';
insert into auth.sessions (id, user_id) values ('00000000-0000-0000-0000-0000000000c9', '00000000-0000-0000-0000-0000000000c9');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c9', pg_temp.signed_in(array['password'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'a sign-in method with no time: a password does not delete');
reset role;
-- A2 was made with an email, and Google was added to it. Written in one transaction here, its two
-- sign-in methods have the same time, so which came first is unknown: nothing deletes it.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a2', pg_temp.signed_in(array['password'], array[60]));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'two sign-in methods of different kinds made at the same moment: a password does not delete');
reset role;
-- Its email sign-in made the earlier, as the login service would: its password deletes it.
update auth.identities set created_at = now() - interval '1 hour'
where user_id = '00000000-0000-0000-0000-0000000000a2' and provider = 'email';
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a2',
                      pg_temp.signed_in(array['password'], array[60]));
select lives_ok($$ select public.delete_my_account() $$,
                'a password sign-in deletes an account made with an email that Google was added to');
reset role;
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-0000000000a2'), 0,
          'and it is deleted');

select * from finish();
rollback;
