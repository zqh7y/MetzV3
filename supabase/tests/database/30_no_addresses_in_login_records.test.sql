-- Tests for 20261217231700_no_addresses_in_login_records.sql: the login service's sessions and audit
-- log keep no network address and no device type.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- ── The triggers and who may call their functions ──────────────────────────────────────────────
select has_trigger('auth', 'sessions', 'drop_address_from_session',
                   'auth.sessions drops the network address and device type');
select has_trigger('auth', 'audit_log_entries', 'drop_address_from_sign_in_record',
                   'auth.audit_log_entries drops the network address');
select is_empty(
  $$ select p.oid::regprocedure, r
     from pg_proc p
     cross join unnest(array['public', 'anon', 'authenticated', 'service_role']) r
     where p.oid in ('private.drop_address_from_session()'::regprocedure,
                     'private.drop_address_from_sign_in_record()'::regprocedure)
       and (case when r = 'public' then exists (
              select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
              where a.grantee = 0 and a.privilege_type = 'EXECUTE')
            else has_function_privilege(r, p.oid, 'execute') end) $$,
  'nobody can call the new private functions');
select ok(
  (select bool_and(p.prosecdef and p.proconfig @> array['search_path=""'])
   from pg_proc p
   where p.oid in ('private.drop_address_from_session()'::regprocedure,
                   'private.drop_address_from_sign_in_record()'::regprocedure)),
  'the trigger functions are security definer with an empty search_path');

-- ── Sessions ───────────────────────────────────────────────────────────────────────────────────
-- Written here as postgres: the login service's own role (supabase_auth_admin) can't be taken on in
-- a test. The triggers fire whoever writes; a sign-in through the real login service was checked
-- against the local stack (docs/project/status.md).
insert into auth.users (id, email, email_confirmed_at, created_at)
values ('00000000-0000-0000-0000-0000000000b1', 'b@example.test', now(), now());

-- A sign-in makes a session with the address and device of the request.
insert into auth.sessions (id, user_id, created_at, user_agent, ip)
values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', now(),
        'Mozilla/5.0 (Linux; Android 15; Pixel 9)', '203.0.113.7');
select is((select row(ip, user_agent)::text from auth.sessions
           where id = '00000000-0000-0000-0000-0000000000c1'),
          row(null::inet, null::text)::text,
          'a new session keeps no network address and no device type');

-- A refresh writes them again, with the time.
update auth.sessions
set refreshed_at = '2026-12-17 12:00', user_agent = 'Mozilla/5.0 (Linux; Android 15; Pixel 9)',
    ip = '198.51.100.23'
where id = '00000000-0000-0000-0000-0000000000c1';
select is((select row(ip, user_agent)::text from auth.sessions
           where id = '00000000-0000-0000-0000-0000000000c1'),
          row(null::inet, null::text)::text,
          'nor after a refresh');
select is((select refreshed_at from auth.sessions
           where id = '00000000-0000-0000-0000-0000000000c1'),
          '2026-12-17 12:00'::timestamp,
          'and the refresh itself is saved');

-- ── The audit log ──────────────────────────────────────────────────────────────────────────────
insert into auth.audit_log_entries (id, payload, created_at, ip_address)
values ('00000000-0000-0000-0000-00000000bb01',
        '{"action": "identity_linked", "actor_id": "00000000-0000-0000-0000-0000000000b1",
          "actor_username": "b@example.test", "log_type": "account"}', now(), '203.0.113.7');
select is((select ip_address from auth.audit_log_entries
           where id = '00000000-0000-0000-0000-00000000bb01')::text,
          '',
          'a new row of the audit log keeps no network address');
select is((select payload::jsonb from auth.audit_log_entries
           where id = '00000000-0000-0000-0000-00000000bb01'),
          '{"action": "identity_linked", "actor_id": "00000000-0000-0000-0000-0000000000b1",
            "actor_username": "b@example.test", "log_type": "account"}'::jsonb,
          'and keeps what was done, and by whom');
update auth.audit_log_entries set ip_address = '198.51.100.23'
where id = '00000000-0000-0000-0000-00000000bb01';
select is((select ip_address from auth.audit_log_entries
           where id = '00000000-0000-0000-0000-00000000bb01')::text,
          '',
          'nor a row changed later');

select * from finish();
rollback;
