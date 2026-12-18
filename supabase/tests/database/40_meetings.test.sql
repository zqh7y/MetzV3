-- Tests for 20261218174528_meetings.sql and 20261218230000_meeting_kind_and_point.sql: who can make,
-- see, change and delete a meeting, what it may hold (its kind, the summary and its "written by AI"
-- mark, the map point), the daily limits, and the hourly clean-up.
begin;
create extension if not exists pgtap with schema extensions;
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    join pg_depend d on d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
    join pg_extension e on e.oid = d.refobjid and e.extname = 'pgtap'
    where not has_function_privilege('anon', p.oid, 'execute')
       or not has_function_privilege('authenticated', p.oid, 'execute')
       or not has_function_privilege('service_role', p.oid, 'execute')
  loop
    execute format('grant execute on function %s to anon, authenticated, service_role', f);
  end loop;
end $$;
select plan(85);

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

-- A and B: accounts on the current terms. C: a confirmed sign-up with no account. D: an account on
-- the older terms. E: an account whose session ended (logged out).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'd@example.test'),
  ('00000000-0000-0000-0000-00000000000e', 'e@example.test');
insert into public.accounts (id, display_name, terms_version) values
  ('00000000-0000-0000-0000-00000000000a', 'A', '2026-12-18'),
  ('00000000-0000-0000-0000-00000000000b', 'B', '2026-12-18'),
  ('00000000-0000-0000-0000-00000000000d', 'D', '2026-12-17'),
  ('00000000-0000-0000-0000-00000000000e', 'E', '2026-12-18');
insert into auth.sessions (id, user_id)
select id, id from auth.users where email in ('a@example.test', 'b@example.test', 'c@example.test',
                                              'd@example.test');

-- Signed out: nothing at all.
set local role anon;
select throws_ok($$ select id from public.meetings $$, '42501', null, 'anon cannot read meetings');
select ok(not has_function_privilege('anon', 'public.save_meeting(uuid, text, timestamptz, text, text, text, text, text, boolean, double precision, double precision, boolean)', 'EXECUTE'),
          'anon cannot save a meeting');
select ok(not has_function_privilege('anon', 'public.use_ai()', 'EXECUTE'), 'anon cannot use the AI');
select ok(not has_function_privilege('anon', 'public.use_geocoding()', 'EXECUTE'), 'anon cannot look up a place');
select ok(not has_function_privilege('anon', 'public.delete_meeting(uuid)', 'EXECUTE'), 'anon cannot delete a meeting');
reset role;
select hasnt_function('public', 'set_meeting_point', 'the server no longer saves map points itself');
select hasnt_function('public', 'begin_locate', 'nor hands out addresses to look up');
select ok(not has_function_privilege('service_role', 'public.use_geocoding()', 'EXECUTE'),
          'the server key cannot count look-ups as nobody');
select ok(not has_function_privilege('service_role', 'public.save_meeting(uuid, text, timestamptz, text, text, text, text, text, boolean, double precision, double precision, boolean)', 'EXECUTE'),
          'the server key cannot save a meeting as nobody');
select ok(not has_table_privilege('authenticated', 'public.meetings', 'INSERT')
          and not has_any_column_privilege('authenticated', 'public.meetings', 'INSERT')
          and not has_any_column_privilege('authenticated', 'public.meetings', 'UPDATE')
          and not has_table_privilege('authenticated', 'public.meetings', 'DELETE'),
          'the app holds no grant to write meetings, whatever the policies say');
select ok(not has_table_privilege('authenticated', 'private.usage_counters', 'SELECT'),
          'the app cannot read the limit counters');

-- No account, older terms, an ended session: refused, with the reason in the hint.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_like($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'Asia/Jerusalem') $$,
                   'Finish signing up first', 'a sign-up with no account cannot make a meeting');
select throws_like($$ select public.use_ai() $$, 'Finish signing up first', 'a sign-up with no account cannot use the AI');
select throws_like($$ select public.use_geocoding() $$, 'Finish signing up first', 'a sign-up with no account cannot look up a place');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select throws_like($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'Asia/Jerusalem') $$,
                   'Accept the current terms first', 'an account on older terms cannot make a meeting');
select throws_like($$ select public.use_ai() $$, 'Accept the current terms first', 'an account on older terms cannot use the AI');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select throws_like($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'Asia/Jerusalem') $$,
                   'Signed out', 'an ended session cannot make a meeting');
select throws_like($$ select public.use_ai() $$, 'Signed out', 'an ended session cannot use the AI');
select throws_like($$ select public.use_geocoding() $$, 'Signed out', 'an ended session cannot look up a place');

-- A makes a meeting.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$ select set_config('test.m1', public.save_meeting(
  meeting_id => null, title => E'  Pizza night \n', starts_at => now() + interval '2 days',
  time_zone => 'Asia/Jerusalem', kind => 'food', place_name => 'Dana''s',
  address => 'Sokolov 80, Holon', summary => E'Pizza and games.\r\nBring 50 shekels.',
  summary_by_ai => true, lat => 32.01, lng => 34.77)::text, true) $$,
  'an organiser can make a meeting');
select is((select organiser_id from public.meetings where id = current_setting('test.m1')::uuid),
          '00000000-0000-0000-0000-00000000000a'::uuid, 'the database sets the organiser');
select is((select title from public.meetings where id = current_setting('test.m1')::uuid),
          'Pizza night', 'the title is trimmed');
select is((select kind from public.meetings where id = current_setting('test.m1')::uuid),
          'food', 'the kind is saved');
select is((select summary from public.meetings where id = current_setting('test.m1')::uuid),
          E'Pizza and games.\nBring 50 shekels.', 'Windows line ends become plain ones');
select ok((select summary_by_ai from public.meetings where id = current_setting('test.m1')::uuid),
          'the summary is marked as the AI''s words');
select ok((select lat = 32.01 and lng = 34.77 and located_at = now() from public.meetings
            where id = current_setting('test.m1')::uuid),
          'the organiser''s map point is saved, with the time it was set');
select matches((select link_id from public.meetings where id = current_setting('test.m1')::uuid),
               '^[A-Za-z0-9_-]{24}$', 'the link id is 24 random characters');
select lives_ok($$ select set_config('test.m2', public.save_meeting(
  meeting_id => null, title => 'Quiet one', starts_at => now() + interval '3 days', time_zone => 'UTC',
  summary => '  ', summary_by_ai => true)::text, true) $$,
  'a meeting needs no place, summary or kind');
select ok((select summary is null and not summary_by_ai and kind = 'other' and lat is null
             and located_at is null
             from public.meetings where id = current_setting('test.m2')::uuid),
          'an empty summary is stored as nothing, never marked as the AI''s; the kind is "other"');

-- What the app cannot do directly.
select throws_ok($$ insert into public.meetings (link_id, organiser_id, title, starts_at, time_zone)
                    values ('AAAAAAAAAAAAAAAAAAAAAAAA', '00000000-0000-0000-0000-00000000000a', 'x', now(), 'UTC') $$,
                 '42501', null, 'the app cannot add a meeting directly');
select throws_ok($$ update public.meetings set title = 'x' $$, '42501', null, 'the app cannot change a meeting directly');
select throws_ok($$ delete from public.meetings $$, '42501', null, 'the app cannot delete a meeting directly');

-- What a meeting may hold.
select throws_like($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'Mars/Olympus') $$,
                   'Unknown time zone', 'an unknown time zone is refused');
select throws_like($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'Factory') $$,
                   'Unknown time zone', 'a zone phones cannot use (Factory) is refused');
select throws_like($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'posix/Asia/Jerusalem') $$,
                   'Unknown time zone', 'a posix/ copy of a zone is refused');
select throws_like($$ select public.save_meeting(null, 'x', now() - interval '2 hours', 'UTC') $$,
                   'Choose a time from now on', 'a new meeting cannot start in the past');
select throws_ok($$ select public.save_meeting(null, '   ', now() + interval '1 day', 'UTC') $$,
                 '23514', 'Check the details', 'a meeting needs a title');
select throws_ok($$ select public.save_meeting(null, repeat('x', 81), now() + interval '1 day', 'UTC') $$,
                 '23514', 'Check the details', 'a title over 80 characters is refused');
select throws_ok($$ select public.save_meeting(null, E'Free \u202Epizza', now() + interval '1 day', 'UTC') $$,
                 '23514', 'Check the details', 'a character that turns the text around is refused');
select throws_ok($$ select public.save_meeting(null, E'Two\nlines', now() + interval '1 day', 'UTC') $$,
                 '23514', 'Check the details', 'a title cannot have a line break');
select throws_ok($$ select public.save_meeting(null, E'Free\u200Bpizza', now() + interval '1 day', 'UTC') $$,
                 '23514', 'Check the details', 'a zero-width space is refused');
select throws_ok($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'UTC', summary => E'Bring\u00ADmoney') $$,
                 '23514', 'Check the details', 'a soft hyphen is refused in the summary');
select throws_ok($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'UTC', summary => repeat('x', 301)) $$,
                 '23514', 'Check the details', 'a summary over 300 characters is refused');
select throws_ok($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'UTC', kind => 'dating') $$,
                 '23514', 'Check the details', 'a kind that isn''t one of the 8 is refused');
select throws_ok($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'UTC', kind => null) $$,
                 '23514', 'Check the details', 'a meeting needs a kind');
select throws_ok($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'UTC', lat => 32) $$,
                 '23514', 'Check the details', 'a point needs both numbers');
select throws_ok($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'UTC', lat => 91, lng => 34) $$,
                 '23514', 'Check the details', 'a point off the globe is refused');
select throws_ok($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'UTC', lat => 32, lng => 'NaN') $$,
                 '23514', 'Check the details', 'a point that isn''t a number is refused');
select throws_ok($$ select public.save_meeting(null, 'x', now() + interval '1 day', 'UTC', lat => 'Infinity', lng => 34) $$,
                 '23514', 'Check the details', 'an endless point is refused');
select throws_ok($$ select public.save_meeting(current_setting('test.m1')::uuid, repeat('x', 81), now() + interval '2 days', 'UTC') $$,
                 '23514', 'Check the details', 'a change that breaks a rule is refused');
-- Postgres writes a refused row into its log with the error (as its detail): the answer carries none.
select is(pg_temp.detail_of($$ select public.save_meeting(null, E'Free \u202Epizza', now() + interval '1 day', 'UTC', address => 'Sokolov 80, Holon') $$),
          '', 'a refused meeting is answered without its row, so the log gets none');

-- B can neither see nor touch A's meeting.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is_empty($$ select id from public.meetings $$, 'another organiser cannot see the meeting');
select throws_like($$ select public.save_meeting(current_setting('test.m1')::uuid, 'Mine now', now() + interval '1 day', 'UTC') $$,
                   'Meeting not found', 'another organiser cannot change the meeting');
select throws_like($$ select public.delete_meeting(current_setting('test.m1')::uuid) $$,
                   'Meeting not found', 'another organiser cannot delete the meeting');
reset role;
select is((select title from public.meetings where id = current_setting('test.m1')::uuid), 'Pizza night',
          'the meeting is unchanged');

-- Changing it: a kept point keeps the time it was set (and stays cleared once the clean-up cleared
-- it); a new point gets a new time; no point, no time. The organiser's hand edit can take away the
-- "written by AI" mark.
reset role;
update public.meetings set located_at = now() - interval '3 days' where id = current_setting('test.m1')::uuid;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.save_meeting(current_setting('test.m1')::uuid, 'Pizza night',
                    now() + interval '2 days', 'Asia/Jerusalem', 'games', 'Dana''s', 'Sokolov 80, Holon',
                    'Pizza and games.', false, keep_point => true) $$,
                'the organiser can change the meeting');
select ok((select lat = 32.01 and lng = 34.77 and located_at = now() - interval '3 days'
             from public.meetings where id = current_setting('test.m1')::uuid),
          'a kept point keeps the time it was set (Google''s 30 days never stretch)');
select ok((select kind = 'games' and not summary_by_ai from public.meetings where id = current_setting('test.m1')::uuid),
          'the kind changes, and a summary the organiser changed is no longer marked as the AI''s');
select lives_ok($$ select public.save_meeting(current_setting('test.m1')::uuid, 'Pizza night',
                    now() + interval '2 days', 'Asia/Jerusalem', 'games', 'Dana''s', 'Sokolov 80, Holon',
                    'Pizza and games.', false, 32.01, 34.77) $$,
                'the organiser can send the same point again');
select ok((select located_at = now() - interval '3 days' from public.meetings where id = current_setting('test.m1')::uuid),
          'the same point sent again keeps the time it was set');
reset role;
update public.meetings set lat = null, lng = null, located_at = null where id = current_setting('test.m1')::uuid;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.save_meeting(current_setting('test.m1')::uuid, 'Pizza night',
                    now() + interval '2 days', 'Asia/Jerusalem', 'games', 'Dana''s', 'Sokolov 80, Holon',
                    'Pizza and games.', keep_point => true) $$,
                'the organiser can save a meeting whose point the clean-up cleared');
select ok((select lat is null and lng is null and located_at is null from public.meetings
            where id = current_setting('test.m1')::uuid),
          'keeping a point the clean-up has cleared never brings it back');
select throws_ok($$ select public.save_meeting(current_setting('test.m1')::uuid, 'Pizza night',
                    now() + interval '2 days', 'Asia/Jerusalem', 'games', 'Dana''s', 'Sokolov 80, Holon',
                    null, false, 32.01, 34.77, true) $$,
                 '23514', 'Check the details', 'a point is sent, or kept, never both');
select lives_ok($$ select public.save_meeting(current_setting('test.m1')::uuid, 'Pizza night',
                    now() + interval '2 days', 'Asia/Jerusalem', 'games', 'Dana''s', 'Herzl 1, Tel Aviv',
                    null, false, 32.06, 34.77) $$,
                'the organiser can move the meeting');
select ok((select lat = 32.06 and located_at = now() from public.meetings where id = current_setting('test.m1')::uuid),
          'a new point gets a new time');
select lives_ok($$ select public.save_meeting(current_setting('test.m1')::uuid, 'Pizza night',
                    now() + interval '2 days', 'Asia/Jerusalem', 'games', 'Dana''s', 'Herzl 1, Tel Aviv') $$,
                'the organiser can take the point away');
select ok((select lat is null and lng is null and located_at is null from public.meetings where id = current_setting('test.m1')::uuid),
          'no point, no time');

-- Daily limits: 5 new meetings (A has made 2), 10 uses of the AI, 20 look-ups.
select lives_ok($$ select public.save_meeting(null, 'm' || n, now() + interval '1 day', 'UTC') from generate_series(3, 5) n $$,
                'an organiser can make 5 meetings a day');
select throws_ok($$ select public.save_meeting(null, 'm6', now() + interval '1 day', 'UTC') $$,
                 '54000', 'Daily limit reached', 'the 6th meeting of the day is refused');
select is(public.use_ai(), 9, 'the AI counts its uses and says how many are left');
select lives_ok($$ select public.use_ai() from generate_series(2, 10) $$, 'an organiser can use the AI 10 times a day');
select throws_ok($$ select public.use_ai() $$, '54000', 'Daily limit reached', 'the 11th use of the AI is refused');
select is(public.use_geocoding(), 19, 'look-ups are counted, and the answer says how many are left');
select lives_ok($$ select public.use_geocoding() from generate_series(2, 20) $$, 'an organiser can look up 20 places a day');
select throws_ok($$ select public.use_geocoding() $$, '54000', 'Daily limit reached',
                 'the 21st look-up of the day is refused');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(public.use_geocoding(), 19, 'each organiser has their own 20');

-- A meeting more than a day past stays as it was; the organiser can still delete it.
reset role;
update public.meetings set starts_at = now() - interval '2 days' where title = 'm3';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select throws_like($$ select public.save_meeting((select id from public.meetings where title = 'm3'), 'm3 again', now() + interval '1 day', 'UTC') $$,
                   'This meeting is over', 'a past meeting cannot be changed');
select lives_ok($$ select public.delete_meeting((select id from public.meetings where title = 'm3')) $$,
                'the organiser can delete their meeting');
select is_empty($$ select id from public.meetings where title = 'm3' $$, 'the meeting is gone');

-- The hourly clean-up: nothing is kept past its 30 days.
reset role;
select is((select schedule from cron.job where jobname = 'clean-up-meetings'), '27 * * * *',
          'the clean-up runs every hour');
update public.meetings set starts_at = now() - interval '30 days' where title = 'm4';
update public.meetings set starts_at = now() - interval '29 days 22 hours' where title = 'm5';
update public.meetings set lat = 1, lng = 1, located_at = now() - interval '30 days'
 where id = current_setting('test.m1')::uuid;
update public.meetings set lat = 2, lng = 2, located_at = now() - interval '29 days 22 hours'
 where id = current_setting('test.m2')::uuid;
insert into private.usage_counters (account_id, day, kind, count)
values ('00000000-0000-0000-0000-00000000000b', (now() at time zone 'UTC')::date - 8, 'ai', 3);
select private.clean_up_meetings();
select is_empty($$ select id from public.meetings where title = 'm4' $$, 'a meeting is deleted 30 days after it starts');
select isnt_empty($$ select id from public.meetings where title = 'm5' $$, 'a meeting is kept until then');
select ok((select lat is null and lng is null and located_at is null from public.meetings
            where id = current_setting('test.m1')::uuid),
          'a point set 30 days ago is cleared');
select is((select lat from public.meetings where id = current_setting('test.m2')::uuid), 2::double precision,
          'a newer point is kept');
select is_empty($$ select 1 from private.usage_counters where account_id = '00000000-0000-0000-0000-00000000000b'
                    and day < (now() at time zone 'UTC')::date $$,
                'limit counters older than 7 days are deleted');

select * from finish();
rollback;
