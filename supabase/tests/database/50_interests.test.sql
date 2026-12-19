-- Tests for 20261218235000_account_interests.sql: what an organiser likes to do, kept in the account,
-- read only by its owner, written only by set_my_interests() and only from the fixed list.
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
select plan(34);

create function pg_temp.act_as(who uuid)
returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    jsonb_build_object('sub', who, 'role', 'authenticated', 'session_id', who)::text, true);
end $$;
grant execute on function pg_temp.act_as(uuid) to authenticated;

-- The detail an error carries (Postgres writes it into its log), or null when there is no error.
create function pg_temp.detail_of(statement text)
returns text
language plpgsql as $$
declare detail text;
begin
  execute statement;
  return null;
exception when others then
  get stacked diagnostics detail = pg_exception_detail;
  return detail;
end $$;
grant execute on function pg_temp.detail_of(text) to authenticated;

-- A and B: accounts with a live session. C: a confirmed sign-up with no account. E: an account
-- whose session ended (logged out).
delete from auth.users;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test'),
  ('00000000-0000-0000-0000-00000000000e', 'e@example.test');
insert into public.accounts (id, display_name, terms_version) values
  ('00000000-0000-0000-0000-00000000000a', 'A', '2026-12-18'),
  ('00000000-0000-0000-0000-00000000000b', 'B', '2026-12-18'),
  ('00000000-0000-0000-0000-00000000000e', 'E', '2026-12-18');
insert into auth.sessions (id, user_id)
select id, id from auth.users where email in ('a@example.test', 'b@example.test', 'c@example.test');

-- The column, and who may call the function.
select col_type_is('public', 'accounts', 'interests', 'text[]', 'accounts.interests is a list of text');
select col_is_null('public', 'accounts', 'interests', 'interests can be empty (never asked)');
select is((select interests from public.accounts where id = '00000000-0000-0000-0000-00000000000a'),
          null, 'a new account has never been asked');
select ok(not has_function_privilege('anon', 'public.set_my_interests(text[])', 'execute'),
          'anon cannot set interests');
select ok(has_function_privilege('authenticated', 'public.set_my_interests(text[])', 'execute'),
          'a signed-in organiser can set interests');
select ok(not has_function_privilege('service_role', 'public.set_my_interests(text[])', 'execute'),
          'the service role is not granted it either');
select ok(not has_column_privilege('authenticated', 'public.accounts', 'interests', 'update'),
          'the app cannot write the column directly');
select ok(not has_column_privilege('anon', 'public.accounts', 'interests', 'select'),
          'anon cannot read the column');

-- Signed out.
set local role anon;
select throws_ok($$ select public.set_my_interests(array['food']) $$, '42501', null,
                 'signed out: refused');
reset role;
select set_config('request.jwt.claims', '{"role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$ select public.set_my_interests(array['food']) $$, '42501', 'Not signed in',
                 'authenticated with no user: refused');
reset role;

-- A chooses: each value once, sorted, whatever order and repeats were sent.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_ok($$ update public.accounts set interests = array['food']
                    where id = '00000000-0000-0000-0000-00000000000a' $$,
                 '42501', null, 'A cannot write the column directly');
select lives_ok($$ select public.set_my_interests(array['sport', 'food', 'board-games', 'food']) $$,
                'A sets interests');
select is((select interests from public.accounts), array['board-games', 'food', 'sport'],
          'A reads them back tidied: each once, sorted');
select is((select count(*)::int from public.accounts), 1, 'A sees only A''s own account');

-- Values not on the list, empty values and missing values are refused, and nothing changes.
select throws_ok($$ select public.set_my_interests(array['food', 'religion']) $$, '23514',
                 'Not an interest Metz knows', 'a value not on the list is refused');
select throws_ok($$ select public.set_my_interests(array['food', null]) $$, '23514', null,
                 'a missing value in the list is refused');
select throws_ok($$ select public.set_my_interests(array['']) $$, '23514', null,
                 'an empty value is refused');
select throws_ok($$ select public.set_my_interests(array['Food']) $$, '23514', null,
                 'values are matched exactly (no other case)');
select throws_ok($$ select public.set_my_interests(null) $$, '23514', 'Choose your interests, or none',
                 'no list at all is refused');
select throws_ok($$ select public.set_my_interests(array_fill('food'::text, array[19])) $$, '23514',
                 'Choose from the list', 'more than 18 values are refused, repeats or not');
select throws_ok($$ select public.set_my_interests(array[array['food', 'beach'], array['sport', 'art']]) $$,
                 '23514', 'Choose from the list', 'a list of lists is refused');
select is(coalesce(pg_temp.detail_of($$ select public.set_my_interests(array['my secret']) $$), ''), '',
          'a refused value never reaches the database log with the row');
select is((select interests from public.accounts), array['board-games', 'food', 'sport'],
          'after the refusals A''s interests are unchanged');

-- Skipping saves an empty list (asked, chose none); every value on the list can be chosen at once.
select lives_ok($$ select public.set_my_interests('{}') $$, 'A skips');
select is((select interests from public.accounts), '{}'::text[], 'skipped: an empty list, not null');
select lives_ok($$ select public.set_my_interests(array['food', 'coffee', 'cooking', 'party', 'music',
                    'movies', 'gaming', 'board-games', 'sport', 'outdoors', 'beach', 'trips', 'study',
                    'books', 'art', 'photography', 'tech', 'hangouts']) $$,
                'all 18 values at once');
select is((select cardinality(interests) from public.accounts), 18, 'all 18 kept');
reset role;

-- B is untouched by A's choices.
select is((select interests from public.accounts where id = '00000000-0000-0000-0000-00000000000b'),
          null, 'B''s interests are untouched');

-- A token carrying another person's session doesn't count as A's.
select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims', jsonb_build_object('sub', '00000000-0000-0000-0000-00000000000a',
  'role', 'authenticated', 'session_id', '00000000-0000-0000-0000-00000000000b')::text, true);
select throws_ok($$ select public.set_my_interests(array['food']) $$, '42501', 'Signed out',
                 'a session that belongs to someone else is refused');
reset role;

-- E logged out (no session); C has no account.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select throws_ok($$ select public.set_my_interests(array['food']) $$, '42501', 'Signed out',
                 'an ended session cannot set interests');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.set_my_interests(array['food']) $$, '42501', 'No account yet',
                 'no account: refused');
reset role;
select is((select interests from public.accounts where id = '00000000-0000-0000-0000-00000000000e'),
          null, 'E''s interests are unchanged');

-- The constraint holds even for a write that skips the function (the service role, a later
-- migration).
select throws_ok($$ update public.accounts set interests = array['nope']
                    where id = '00000000-0000-0000-0000-00000000000b' $$,
                 '23514', null, 'the table refuses a value not on the list');
select throws_ok($$ update public.accounts set interests = array[array['food'], array['beach']]
                    where id = '00000000-0000-0000-0000-00000000000b' $$,
                 '23514', null, 'the table refuses a list of lists');

select * from finish();
rollback;
