-- Tests for 20261217184648_accounts.sql: creating, reading, renaming and deleting organiser accounts,
-- the 16+ check, and the clean-up of unfinished sign-ups. Mostly what each role can NOT do.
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
select plan(125);

-- Act as a signed-in user, with the claims Supabase Auth puts in the access token. Each test user's
-- session has the user's own id; pass another to act with a session that no longer exists.
create function pg_temp.act_as(who uuid, amr jsonb default '[]'::jsonb, session uuid default null)
returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    jsonb_build_object('sub', who, 'role', 'authenticated', 'amr', amr,
                       'session_id', coalesce(session, who))::text, true);
end $$;
-- An `amr` claim: the way the person signed in, and how many seconds ago.
create function pg_temp.signed_in(method text, seconds_ago int) returns jsonb
language sql as $$
  select jsonb_build_array(jsonb_build_object(
    'method', method, 'timestamp', extract(epoch from now())::bigint - seconds_ago))
$$;
grant execute on function pg_temp.act_as(uuid, jsonb, uuid), pg_temp.signed_in(text, int)
  to anon, authenticated;
-- Today in the earliest time zone, as create_my_account() counts it, and the date of birth of
-- someone who turns 16 today.
create temp table day as
  select (now() at time zone 'Etc/GMT-14')::date as today,
         ((now() at time zone 'Etc/GMT-14')::date - interval '16 years')::date as sixteen_today;
grant select on day to anon, authenticated;

-- Start from no users and an empty audit log, whatever the local database holds (rolled back with
-- the test).
delete from auth.users;
delete from auth.audit_log_entries;
delete from private.sign_in_record_deletions;
-- A, B and E have confirmed emails; C hasn't. Old and New never finished signing up. E is under 16
-- and signed up 10 minutes ago.
insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', now(), now()),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', now(), now() - interval '3 days'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test', null, now()),
  ('00000000-0000-0000-0000-00000000000e', 'e@example.test', now(), now() - interval '10 minutes'),
  ('00000000-0000-0000-0000-0000000000d1', 'old@example.test', now(), now() - interval '25 hours'),
  ('00000000-0000-0000-0000-0000000000d2', 'new@example.test', now(), now() - interval '23 hours');
-- A signed up with the emailed code, which gives the account an email identity: its password is what
-- confirms deleting it.
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a',
        '{"sub": "00000000-0000-0000-0000-00000000000a", "email": "a@example.test",
          "email_verified": true}', 'email', now(), now());
insert into auth.sessions (id, user_id)
select id, id from auth.users where email in ('a@example.test', 'b@example.test', 'c@example.test',
                                              'e@example.test');
-- Supabase Auth's audit log keeps each person's email, with no foreign key to their user: as the one
-- who acted, or, when the service acted with the secret key (actor all zeros), as the one it acted
-- on. One row names no one, and one is the service acting on no one in particular.
insert into auth.audit_log_entries (id, payload, created_at)
select gen_random_uuid(),
       json_build_object('action', 'login', 'actor_id', id, 'actor_username', email), now()
from auth.users where email in ('a@example.test', 'b@example.test', 'old@example.test');
-- E's own: the code request that started the sign-up, and a login 5 minutes later.
insert into auth.audit_log_entries (id, payload, created_at)
values (gen_random_uuid(),
        json_build_object('action', 'user_confirmation_requested',
                          'actor_id', '00000000-0000-0000-0000-00000000000e',
                          'actor_username', 'e@example.test'), now() - interval '10 minutes'),
       (gen_random_uuid(),
        json_build_object('action', 'login', 'actor_id', '00000000-0000-0000-0000-00000000000e',
                          'actor_username', 'e@example.test'), now() - interval '5 minutes');
insert into auth.audit_log_entries (id, payload, created_at)
select gen_random_uuid(),
       json_build_object('action', 'user_signedup', 'actor_id', '00000000-0000-0000-0000-000000000000',
                         'actor_username', 'service_role',
                         'traits', json_build_object('provider', 'email', 'user_email', email,
                                                     'user_id', id, 'user_phone', '')), now()
from auth.users where email in ('b@example.test', 'e@example.test', 'old@example.test');
insert into auth.audit_log_entries (id, payload, created_at)
values (gen_random_uuid(), json_build_object('action', 'token_revoked'), now()),
       (gen_random_uuid(), json_build_object('action', 'user_modified',
                                             'actor_id', '00000000-0000-0000-0000-000000000000',
                                             'actor_username', 'service_role'), now());
-- What people deleted before did: Gone; F, whose email B has now; and someone who had E's id before E
-- (the secret key can create a user with a chosen id), before E signed up. And what B did under the
-- email B had before changing it.
insert into auth.audit_log_entries (id, payload, created_at)
select gen_random_uuid(), json_build_object('action', 'login', 'actor_id', who, 'actor_username', email),
       now() - at
from (values ('00000000-0000-0000-0000-0000000000f1'::uuid, 'gone@example.test', interval '0'),
             ('00000000-0000-0000-0000-0000000000f2', 'b@example.test', interval '2 days'),
             ('00000000-0000-0000-0000-00000000000e', 'previous@example.test', interval '1 hour'),
             ('00000000-0000-0000-0000-00000000000b', 'b-before@example.test', interval '1 day'))
  as earlier(who, email, at);

-- Each audit log clean-up holds lock 4210172001 until the end of its transaction, so they take
-- turns. The nightly one is tried inside a savepoint (undone after), before anything else holds it.
savepoint night;
select private.delete_sign_in_records_of_deleted_users();
select exists (select 1 from pg_locks
               where locktype = 'advisory' and pid = pg_backend_pid() and mode = 'ExclusiveLock'
                 and classid::text = '0' and objid::text = '4210172001' and objsubid = 1)
  as night_locks \gset
rollback to savepoint night;
select ok(:'night_locks'::boolean, 'the nightly clean-up takes lock 4210172001');
select ok(not exists (select 1 from pg_locks where locktype = 'advisory' and pid = pg_backend_pid()),
          'and it is released when its transaction ends');

-- Anon: nothing.
set local role anon;
select throws_ok(
  $$ select public.create_my_account((select sixteen_today from day), '2026-12-18', 'Anon') $$,
  '42501', null, 'anon cannot create an account');
select throws_ok($$ select * from public.accounts $$, '42501', null, 'anon cannot read accounts');
select throws_ok($$ select public.delete_my_account() $$, '42501', null, 'anon cannot delete an account');
reset role;

-- An unconfirmed email can't make an account.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ select public.create_my_account((select sixteen_today from day), '2026-12-18', 'C') $$,
  '42501', 'Confirm your email first', 'an unconfirmed email cannot create an account');
reset role;

-- A session that has ended (logged out, or replaced by a password change) can't create an account,
-- though its access token hasn't expired yet.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a', '[]',
                      '00000000-0000-0000-0000-0000000000ff');
select throws_ok(
  $$ select public.create_my_account((select sixteen_today from day), '2026-12-18', 'A') $$,
  '42501', 'Signed out', 'an ended session cannot create an account');
reset role;

-- The age check.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$ select public.create_my_account(null, '2026-12-18', 'A') $$,
  '23514', null, 'a missing date of birth is refused');
select throws_ok(
  $$ select public.create_my_account((select today + 1 from day), '2026-12-18', 'A') $$,
  '23514', 'The date of birth is not possible', 'a date of birth in the future is refused');
select throws_ok(
  $$ select public.create_my_account('1899-12-31', '2026-12-18', 'A') $$,
  '23514', null, 'a date of birth before 1900 is refused');
select throws_ok(
  $$ select public.create_my_account((select sixteen_today from day), '2020-01-01', 'A') $$,
  '23514', 'Accept the current terms first', 'an old terms version is refused');
select throws_ok(
  $$ select public.create_my_account((select sixteen_today from day), '2026-12-17', 'A') $$,
  '23514', 'Accept the current terms first',
  'the terms before the Google Maps notice (2026-12-17) are refused');
select throws_ok(
  $$ select public.create_my_account((select sixteen_today from day), null, 'A') $$,
  '23514', null, 'a missing terms version is refused');
select is(public.create_my_account((select sixteen_today from day), '2026-12-18', 'Artem'), 'created',
          'someone who turns 16 today can create an account');
select throws_ok(
  $$ select public.create_my_account((select sixteen_today from day), '2026-12-18', 'Artem') $$,
  '23505', null, 'an account cannot be created twice');
-- The duplicate check comes before the age check, so an existing account sending an under-16 date
-- is refused as a duplicate and never deleted.
select throws_ok(
  $$ select public.create_my_account((select sixteen_today + 1 from day), '2026-12-18', 'Artem') $$,
  '23505', null, 'an existing account sending an under-16 date is refused as a duplicate');
reset role;
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 1,
          'and is not deleted');

-- Under 16: refused, and the sign-up is deleted at once. What the audit log keeps about it goes within
-- minutes: a job does it, after a minute, not the request.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select is(public.create_my_account((select sixteen_today + 1 from day), '2026-12-18', 'E'), 'too_young',
          'one day short of 16 is refused');
reset role;
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-00000000000e'), 0,
          'the sign-up of someone under 16 is deleted at once');
select columns_are('private', 'sign_in_record_deletions', array['who', 'signed_up_at', 'requested_at'],
                   'the queue of refusals has room for a random id and two times, nothing else');
select results_eq(
  $$ select who, signed_up_at = now() - interval '10 minutes', requested_at = now()
     from private.sign_in_record_deletions $$,
  $$ values ('00000000-0000-0000-0000-00000000000e'::uuid, true, true) $$,
  'the refusal is queued with their random id and when their sign-up started');
-- The same id refused again before the job runs (the secret key can create a login with a chosen
-- id): refused too, and the queue keeps the earlier start and the later refusal.
update private.sign_in_record_deletions set requested_at = now() - interval '30 seconds';
insert into auth.users (id, email, email_confirmed_at, created_at)
values ('00000000-0000-0000-0000-00000000000e', 'e2@example.test', now(), now() - interval '2 minutes');
insert into auth.sessions (id, user_id)
values ('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000e');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select is(public.create_my_account((select sixteen_today + 1 from day), '2026-12-18', 'E'), 'too_young',
          'the same id refused again before the job runs is refused too');
reset role;
select results_eq(
  $$ select who, signed_up_at = now() - interval '10 minutes', requested_at = now()
     from private.sign_in_record_deletions $$,
  $$ values ('00000000-0000-0000-0000-00000000000e'::uuid, true, true) $$,
  'the queue keeps the earlier start and the later refusal');
select is(private.delete_sign_in_records_of_refused_sign_ups(), 0, 'the job waits a minute after it');
update private.sign_in_record_deletions set requested_at = now() - interval '61 seconds';
-- A refusal 30 seconds old, and one of an id that has an Auth user again (A).
insert into private.sign_in_record_deletions (who, signed_up_at, requested_at)
values ('00000000-0000-0000-0000-0000000000f3', now() - interval '1 hour', now() - interval '30 seconds'),
       ('00000000-0000-0000-0000-00000000000a', now() - interval '1 day', now() - interval '2 minutes');
select is(private.delete_sign_in_records_of_refused_sign_ups(), 2,
          'then deletes what they did since their sign-up started');
select ok(exists (select 1 from pg_locks
                  where locktype = 'advisory' and pid = pg_backend_pid() and mode = 'ExclusiveLock'
                    and classid::text = '0' and objid::text = '4210172001' and objsubid = 1),
          'the clean-ups of the audit log take turns (lock 4210172001)');
select is(pg_advisory_unlock(4210172001), false, 'the lock is held until the end of the transaction');
select results_eq($$ select who from private.sign_in_record_deletions $$,
                  $$ values ('00000000-0000-0000-0000-0000000000f3'::uuid) $$,
                  'a refusal less than a minute old waits for the next run; the others are done');
select is((select count(*)::int from auth.audit_log_entries
           where payload ->> 'actor_username' = 'e@example.test'), 0,
          'nothing they did stays in the audit log');
select is((select payload -> 'traits' ->> 'user_email' from auth.audit_log_entries
           where payload -> 'traits' ->> 'user_id' = '00000000-0000-0000-0000-00000000000e'),
          'e@example.test',
          'what the service did to them waits for the night (the record of what the secret key did)');
select is((select count(*)::int from auth.audit_log_entries
           where payload ->> 'actor_username' = 'previous@example.test'), 1,
          'what someone else did with their id before they signed up waits for the night');
select is((select count(*)::int from auth.audit_log_entries
           where payload ->> 'actor_id' in ('00000000-0000-0000-0000-0000000000f1',
                                            '00000000-0000-0000-0000-0000000000f2')), 2,
          'what other deleted people did waits for the night');
select is((select count(*)::int from auth.audit_log_entries
           where payload ->> 'actor_id' = '00000000-0000-0000-0000-00000000000a'), 1,
          'an id that has an Auth user again keeps its rows');
update private.sign_in_record_deletions set requested_at = now() - interval '61 seconds';
select is(private.delete_sign_in_records_of_refused_sign_ups(), 0, 'the next run finds nothing more');
select is((select count(*)::int from private.sign_in_record_deletions), 0, 'and empties the queue');
select is((select count(*)::int from auth.audit_log_entries), 12, 'everyone else''s audit rows stay');

select results_eq(
  $$ select display_name, terms_version, terms_accepted_at = now(), age_confirmed_at = now()
     from public.accounts where id = '00000000-0000-0000-0000-00000000000a' $$,
  $$ values ('Artem', '2026-12-18', true, true) $$,
  'the account keeps the name and terms version, with the database''s own timestamps');
select hasnt_column('public', 'accounts', 'birth_date', 'the date of birth is not stored');

-- Display names.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
-- By the name checks' own message, so a refusal for another reason (the age) can't pass for one.
select throws_like(format($$ select public.create_my_account(%L, '2026-12-18', %L) $$,
                          (select sixteen_today from day), n),
                   '%violates check constraint "accounts_display_name_%',
                   format('the display name %s is refused', d))
from (values ('', 'empty'),
             (repeat('x', 41), 'of 41 characters'),
             (' Bo', 'with a leading space'),
             ('Bo ', 'with a trailing space'),
             (E'Bo\tB', 'with a tab'),
             (E'a\u202Eb', 'with a right-to-left override'),
             (E'a\u200Bb', 'with a zero-width space'),
             (E'a\u2066b', 'with a direction isolate'),
             (E'a\u00ADb', 'with a soft hyphen'),
             (E'a\u0085b', 'with a next-line control character'),
             (E'a\u061Cb', 'with an Arabic letter mark'),
             (E'a\u180Eb', 'with a Mongolian vowel separator'),
             (E'a\uFEFFb', 'with a byte order mark'),
             (E'a\uFFF9b', 'with an interlinear annotation anchor'),
             (E'\u00A0Bo', 'starting with a no-break space'),
             (E'Bo\u3000', 'ending with an ideographic space'),
             (E'\u3164', 'that is only a Hangul filler'),
             (E'\u2800', 'that is only a blank braille pattern'),
             (E'a\U000E0041b', 'with an invisible tag character'),
             (E'a\u034Fb', 'with a combining grapheme joiner'),
             (E'a\uFE00b', 'with a variation selector'),
             (E'a\uE000b', 'with a private-use character'),
             (E'a\u17B4b', 'with a Khmer inherent vowel'),
             (E'a\u180Bb', 'with a Mongolian variation selector'),
             (E'a\uFFF0b', 'with an unassigned specials character'),
             (E'a\U000E0080b', 'with an unassigned default-ignorable character'),
             (E'a\U0002FFFEb', 'with a non-character'),
             (E'a\U000EFFFFb', 'with the last non-character before private use'),
             (E'\u0301', 'that is only a combining accent'),
             (E'\uFE0F', 'that is only an emoji variation selector'),
             (E'a\u0301\u0302\u0303\u0304\u0305', 'with 5 combining marks in a row')) as bad(n, d);
select throws_ok(
  $$ select public.create_my_account((select sixteen_today from day), '2026-12-18', null) $$,
  '23502', null, 'a missing display name is refused');
select lives_ok(
  $$ select public.create_my_account((select sixteen_today - 7000 from day), '2026-12-18', 'ארטיום Шербань') $$,
  'a name in Hebrew and Cyrillic is accepted');
reset role;

-- Reading and changing accounts.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
-- Combining marks where they belong are fine.
select lives_ok(
  format($$ update public.accounts set display_name = %L where id = '00000000-0000-0000-0000-00000000000a' $$, n),
  format('a display name %s is accepted', d))
from (values (E'a\u0301\u0302\u0303\u0304', 'with 4 combining marks in a row'),
             (E'\u05E9\u05C1\u05B8\u05DC\u05D5\u05B9\u05DD', 'in Hebrew with vowel points'),
             (E'Bo \u2764\uFE0F', 'with a red heart emoji'),
             (E'Bo 1\uFE0F\u20E3', 'with a keycap emoji')) as good(n, d);
select results_eq($$ select id::text from public.accounts $$,
                  $$ values ('00000000-0000-0000-0000-00000000000a') $$,
                  'an organiser sees only their own account');
select lives_ok(
  $$ update public.accounts set display_name = 'Artem S' where id = '00000000-0000-0000-0000-00000000000a' $$,
  'an organiser can change their display name');
select lives_ok(
  $$ update public.accounts set display_name = 'Hacked' where id = '00000000-0000-0000-0000-00000000000b' $$,
  'changing someone else''s display name changes nothing (checked below)');
select lives_ok(
  $$ update public.accounts set display_name = 'Artem S' $$,
  'an update with no filter changes only the organiser''s own name (checked below)');
select throws_ok(
  $$ update public.accounts set display_name = ' x' where id = '00000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'a renamed display name is checked too');
select throws_ok(
  format($$ update public.accounts set %I = %s where id = '00000000-0000-0000-0000-00000000000a' $$, col, val),
  '42501', null, format('an organiser cannot change %s', col))
from (values ('terms_version', $v$'2030-01-01'$v$),
             ('terms_accepted_at', 'now()'),
             ('age_confirmed_at', 'now()'),
             ('created_at', 'now()'),
             ('id', $v$'00000000-0000-0000-0000-00000000000c'$v$)) as c(col, val);
select throws_ok(
  $$ insert into public.accounts (id, display_name, terms_version)
     values ('00000000-0000-0000-0000-00000000000c', 'C', '2026-12-17') $$,
  '42501', null, 'an organiser cannot add an account row directly');
select throws_ok($$ delete from public.accounts $$, '42501', null,
                 'an organiser cannot delete account rows directly');
reset role;
-- A session that has ended renames nothing, though its access token hasn't expired yet. It can still
-- read its own account.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a', '[]',
                      '00000000-0000-0000-0000-0000000000ff');
select is_empty(
  $$ update public.accounts set display_name = 'Ended' where id = '00000000-0000-0000-0000-00000000000a'
     returning id $$,
  'an ended session cannot change the display name');
select results_eq($$ select display_name from public.accounts $$, $$ values ('Artem S') $$,
                  'an ended session still reads its own account');
reset role;
select is((select display_name from public.accounts where id = '00000000-0000-0000-0000-00000000000b'),
          'ארטיום Шербань', 'the other organiser''s name is unchanged');
select is((select display_name from public.accounts where id = '00000000-0000-0000-0000-00000000000a'),
          'Artem S', 'the organiser''s own name changed');

-- Deleting an account: only soon after signing in with the password, from a session that still exists.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'deleting needs a recent sign-in');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a', pg_temp.signed_in('otp', 10));
select throws_ok($$ select public.delete_my_account() $$, '42501', null,
                 'an email code sign-in is not enough to delete');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a', pg_temp.signed_in('password', 301));
select throws_ok($$ select public.delete_my_account() $$, '42501', null,
                 'a password sign-in more than 5 minutes ago is not enough');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a', pg_temp.signed_in('password', 60),
                      '00000000-0000-0000-0000-0000000000ff');
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Signed out',
                 'an ended session cannot delete, even after a recent password sign-in');
reset role;
-- B has no email identity (an account made with Google has none): a password is not its proof.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b', pg_temp.signed_in('password', 60));
select throws_ok($$ select public.delete_my_account() $$, '42501', 'Sign in again first',
                 'a password sign-in does not delete an account without an email identity');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a', pg_temp.signed_in('password', 60));
select lives_ok($$ select public.delete_my_account() $$, 'a recent password sign-in deletes the account');
reset role;
select is((select count(*)::int from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 0,
          'the Auth user is deleted');
select is((select count(*)::int from public.accounts where id = '00000000-0000-0000-0000-00000000000a'), 0,
          'the account row is deleted with it');
select is((select count(*)::int from public.accounts where id = '00000000-0000-0000-0000-00000000000b'), 1,
          'other accounts are untouched');

-- Unfinished sign-ups: deleted after a day, never an account.
select is(private.delete_unfinished_sign_ups(), 1, 'one unfinished sign-up is over a day old');
select results_eq(
  $$ select email from auth.users order by email $$,
  $$ values ('b@example.test'::varchar), ('c@example.test'), ('new@example.test') $$,
  'the old unfinished sign-up is gone; accounts and newer sign-ups stay');
-- Then the audit log's rows about the people deleted since: what the account (A), the unfinished
-- sign-up (Old) and the people deleted before (Gone, F, E's id before E) did is deleted, by their id,
-- whatever the email; what the service did to Old and to E (refused earlier) keeps only the id. Not
-- B's, under either email, and not the rows that name no one.
select is(private.delete_sign_in_records_of_deleted_users(), 7,
          'the audit log''s rows about deleted people are deleted or cleared');
select results_eq(
  $$ select concat_ws(' ', payload ->> 'action',
                      coalesce(payload -> 'traits' ->> 'user_email', payload ->> 'actor_username', 'no one'),
                      payload -> 'traits' ->> 'user_id')
     from auth.audit_log_entries order by 1 $$,
  $$ values ('login b-before@example.test'), ('login b@example.test'), ('token_revoked no one'),
            ('user_modified service_role'),
            ('user_signedup b@example.test 00000000-0000-0000-0000-00000000000b'),
            ('user_signedup service_role 00000000-0000-0000-0000-00000000000e'),
            ('user_signedup service_role 00000000-0000-0000-0000-0000000000d1') $$,
  'everyone else''s rows stay, and the service''s actions, without a deleted person''s email');
select is((select count(*)::int from auth.audit_log_entries
           where payload::text ~ '"(a|e|old|gone|previous)@example\.test"'), 0,
          'no row keeps a deleted person''s email');
select is_empty(
  $$ select payload from auth.audit_log_entries
     where payload -> 'traits' ->> 'user_id' in ('00000000-0000-0000-0000-00000000000e',
                                                 '00000000-0000-0000-0000-0000000000d1')
       and (payload -> 'traits')::jsonb <> jsonb_build_object('user_id', payload -> 'traits' ->> 'user_id') $$,
  'what the service did to a deleted person keeps their id and nothing else');
select results_eq(
  $$ select jobname::text, command, schedule from cron.job
     where jobname in ('delete-unfinished-sign-ups', 'delete-sign-in-records-of-deleted-users',
                       'delete-sign-in-records-of-refused-sign-ups')
     order by schedule $$,
  $$ values ('delete-sign-in-records-of-refused-sign-ups',
             'select private.delete_sign_in_records_of_refused_sign_ups()', '*/5 * * * *'),
            ('delete-unfinished-sign-ups', 'select private.delete_unfinished_sign_ups()', '17 3 * * *'),
            ('delete-sign-in-records-of-deleted-users',
             'select private.delete_sign_in_records_of_deleted_users()', '47 3 * * *') $$,
  'the clean-ups run every night, the audit log''s after the sign-ups'', and every 5 minutes for refusals');

-- The private schema is out of reach of every API role.
select ok(not has_schema_privilege(r, 'private', 'USAGE'), format('%s cannot use the private schema', r))
from unnest(array['anon', 'authenticated', 'service_role']) r;
select is_empty(
  $$ select r, privilege from unnest(array['anon', 'authenticated', 'service_role']) r,
       unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) privilege
     where has_table_privilege(r, 'private.sign_in_record_deletions', privilege) $$,
  'no API role has any right on the queue of refused sign-ups');
select is(private.current_terms_version(), '2026-12-18', 'the terms version');

-- The rls schema: what row level security policies call. Signed-in requests may use it; nothing else.
select ok(not has_schema_privilege(r, 'rls', 'USAGE'), format('%s cannot use the rls schema', r))
from unnest(array['anon', 'service_role']) r;
select ok(has_schema_privilege('authenticated', 'rls', 'USAGE'), 'authenticated can use the rls schema');
select results_eq(
  $$ select r || ': ' || p.oid::regprocedure::text
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace,
          unnest(array['anon', 'authenticated', 'service_role']) r
     where n.nspname = 'rls' and has_function_privilege(r, p.oid, 'EXECUTE') $$,
  $$ values ('authenticated: rls.session_is_live()') $$,
  'only authenticated can execute anything in rls, and only session_is_live');
select is_empty(
  $$ select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'rls'
       and (not p.prosecdef
            or not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c
                           where c in ('search_path=""', 'search_path='))) $$,
  'every function in rls is security definer and sets search_path to empty');

-- "Today" is the date in UTC+14, where the date changes first, so nobody is refused on the day they
-- turn 16 where they live. The age tests above only see this between 10:00 and 24:00 UTC.
select ok(
  (select prosrc from pg_proc where oid = 'public.create_my_account(date, text, text)'::regprocedure)
    like '%now() at time zone ''Etc/GMT-14''%',
  'create_my_account takes today as the date in UTC+14');

-- Someone without an account cannot skip create_my_account() by adding their own row.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ insert into public.accounts (id, display_name, terms_version)
     values ('00000000-0000-0000-0000-00000000000c', 'C', '2026-12-17') $$,
  '42501', null, 'someone without an account cannot insert their own row');
reset role;
select ok(not has_function_privilege('anon', 'public.create_my_account(date, text, text)', 'EXECUTE'),
          'anon cannot execute create_my_account');
select ok(not has_function_privilege('anon', 'public.delete_my_account()', 'EXECUTE'),
          'anon cannot execute delete_my_account');
select is_empty(
  $$ select r || ': ' || p.oid::regprocedure::text
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace,
          unnest(array['anon', 'authenticated', 'service_role']) r
     where n.nspname = 'private' and has_function_privilege(r, p.oid, 'EXECUTE') $$,
  'no API role can execute a function in private');
select is_empty(
  $$ select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'private'
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c
                       where c in ('search_path=""', 'search_path=')) $$,
  'every function in private sets search_path to empty');

select ok(not has_table_privilege(r, 'public.accounts', 'INSERT,DELETE,TRUNCATE,REFERENCES,TRIGGER'),
          format('%s cannot insert, delete, truncate, reference or add triggers to accounts', r))
from unnest(array['anon', 'authenticated']) r;

select * from finish();
rollback;
