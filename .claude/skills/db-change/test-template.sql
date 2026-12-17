-- Tests for <the migration>. Copy into supabase/tests/database/<NN>_<name>.test.sql.
-- Test what each role can and cannot do, not only the happy path. Every test must be seen failing once.
begin;
create extension if not exists pgtap with schema extensions;
-- The tests below call pgTAP while acting as anon and authenticated. Our secure defaults stop new
-- functions being callable by everyone, and pgTAP is installed after the migrations, so let those
-- roles call pgTAP's own functions (only where they can't yet). Rolled back with the test.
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
select plan(11);

-- Two users. The test runs as `postgres` until `set local role`.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');
-- An item of A's with a known id, added as postgres (which bypasses row level security).
insert into public.example_items (id, owner_id, title) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', 'A''s other item');

-- Act as user A.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';

select lives_ok(
  $$ insert into public.example_items (title) values ('A''s item') $$,
  'a user can add an item'
);
select is(
  (select owner_id from public.example_items where title = 'A''s item'),
  '00000000-0000-0000-0000-00000000000a'::uuid,
  'the database sets the owner, not the client'
);
select throws_ok(
  $$ insert into public.example_items (title, owner_id) values ('fake', '00000000-0000-0000-0000-00000000000b') $$,
  '42501', null,
  'a user cannot set the owner'
);
select throws_ok(
  $$ update public.example_items set status = 'closed' $$,
  '42501', null,
  'a user cannot change a protected column directly'
);
select lives_ok(
  $$ select public.close_example_item((select id from public.example_items where title = 'A''s item')) $$,
  'the owner can close the item through the function'
);
select is(
  (select status from public.example_items where title = 'A''s item'),
  'closed',
  'the function changed the status'
);

-- Act as user B.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select is_empty($$ select id from public.example_items $$, 'another user cannot see the item');
select throws_ok(
  $$ select public.close_example_item('00000000-0000-0000-0000-0000000000c1') $$,
  'P0002', null,
  'another user cannot close the item'
);

-- Back to postgres, to look past row level security.
reset role;
select is(
  (select status from public.example_items where id = '00000000-0000-0000-0000-0000000000c1'),
  'open',
  'the other user did not close the item'
);

-- Signed out.
set local role anon;
select throws_ok(
  $$ select id from public.example_items $$,
  '42501', null,
  'anon cannot read the table at all'
);
select ok(
  not has_function_privilege('anon', 'public.close_example_item(uuid)', 'EXECUTE'),
  'anon cannot call the function'
);

select * from finish();
rollback;
