-- Meetings (phase 3): an organiser makes, changes and deletes their own meetings. Nobody else reads
-- any yet (guests and the link come in phase 4). Nothing is written directly by the app: every change
-- goes through a function below, which checks the person has an account on the current terms and a
-- session that still exists, and counts the daily limits (the owner's decision of 18 December:
-- 5 new meetings, 10 uses of the AI and 20 address look-ups a day per account).
-- The map point is the place Google finds for the meeting's address. Only the server writes it
-- (set_meeting_point(), the service role), and only while the address is still the one it looked up.
-- An hourly job deletes meetings 30 days after they start, clears points found 30 days ago (Google's
-- limit on keeping coordinates) and old limit counters.

-- The spaces JavaScript's trim() removes (the same list as accounts_display_name_trimmed), trimmed
-- from both ends; an empty result is null. Windows line ends become plain ones.
create function private.tidy(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(
    regexp_replace(
      replace(value, E'\r\n', E'\n'),
      '^[\t\n\u000b\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+|[\t\n\u000b\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+$',
      '', 'g'),
    '')
$$;

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  -- The id in the meeting's link (phase 4): 18 random bytes, 24 characters. Unguessable, unlike the
  -- row's id, which never leaves the organiser's own app.
  link_id text not null unique,
  organiser_id uuid not null references public.accounts (id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  -- The place's time zone (an IANA name, from the organiser's phone), so the time shows as meant.
  time_zone text not null,
  place_name text,
  address text,
  description text,
  notes text,
  -- The AI's short summary for guests.
  summary text,
  status text not null default 'posted',
  -- The map point, and the address and time Google gave it for. Written by set_meeting_point() only.
  lat double precision,
  lng double precision,
  located_address text,
  located_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meetings_link_id_format check (link_id ~ '^[A-Za-z0-9_-]{24}$'),
  constraint meetings_status check (status in ('posted', 'cancelled')),
  constraint meetings_time_zone_format check (time_zone ~ '^[A-Za-z0-9_+/-]{1,64}$'),
  constraint meetings_title_length check (char_length(title) between 1 and 80),
  constraint meetings_place_name_length check (char_length(place_name) between 1 and 100),
  constraint meetings_address_length check (char_length(address) between 1 and 200),
  constraint meetings_description_length check (char_length(description) between 1 and 1000),
  constraint meetings_notes_length check (char_length(notes) between 1 and 500),
  constraint meetings_summary_length check (char_length(summary) between 1 and 300),
  -- Trimmed, as private.tidy() leaves them.
  constraint meetings_trimmed check (
    title = private.tidy(title)
    and place_name is not distinct from private.tidy(place_name)
    and address is not distinct from private.tidy(address)
    and description is not distinct from private.tidy(description)
    and notes is not distinct from private.tidy(notes)
    and summary is not distinct from private.tidy(summary)
  ),
  -- No control characters (line breaks only in the longer texts), none of the characters that turn
  -- the direction of the text around (embeddings, overrides, isolates), which could disguise what a
  -- line says, and none of the invisible ones that could hide inside a word or a link (soft hyphen,
  -- zero-width space, word joiner and the invisible maths operators, zero-width no-break space). The
  -- marks that only set a direction (U+200E, U+200F), which Hebrew keyboards type, and the joiners
  -- emoji and some scripts use (U+200C, U+200D) are allowed.
  constraint meetings_lines_plain check (
    concat(title, place_name, address)
      !~ '[\u0001-\u001f\u007f-\u009f\u00ad\u200b\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]'
  ),
  constraint meetings_texts_plain check (
    concat(description, notes, summary)
      !~ '[\u0001-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u200b\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]'
  ),
  constraint meetings_point check (
    (lat is null) = (lng is null)
    and (lat is null) = (located_at is null)
    and (lat is null) = (located_address is null)
    and (lat is null or (lat between -90 and 90 and lng between -180 and 180))
  )
);

create index meetings_organiser_id_starts_at_idx on public.meetings (organiser_id, starts_at);
create index meetings_starts_at_idx on public.meetings (starts_at);
create index meetings_located_at_idx on public.meetings (located_at) where located_at is not null;

alter table public.meetings enable row level security;

-- The organiser reads their own meetings. No insert, update or delete grant: the functions below do
-- all the writing.
grant select on public.meetings to authenticated;

create policy "organisers read their own meetings" on public.meetings
  for select to authenticated
  using (organiser_id = (select auth.uid()));

-- How many times each account did each limited thing each day (UTC). Kept 7 days.
create table private.usage_counters (
  account_id uuid not null references public.accounts (id) on delete cascade,
  day date not null,
  kind text not null,
  count integer not null,
  primary key (account_id, day, kind),
  constraint usage_counters_kind check (kind in ('ai', 'meeting', 'locate')),
  constraint usage_counters_count check (count between 1 and 1000)
);
alter table private.usage_counters enable row level security;

-- Who may change meetings: the caller, signed in with a session that still exists, with an account
-- on the current terms. Returns their id. Raises the reason otherwise; the hint tells the app.
create function private.organiser()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  accepted text;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not rls.session_is_live() then
    raise exception 'Signed out' using errcode = '42501', hint = 'signed_out';
  end if;
  select a.terms_version into accepted from public.accounts a where a.id = me;
  if not found then
    raise exception 'Finish signing up first' using errcode = '42501', hint = 'no_account';
  end if;
  if accepted is distinct from private.current_terms_version() then
    raise exception 'Accept the current terms first' using errcode = '42501', hint = 'terms';
  end if;
  return me;
end;
$$;

-- Counts one use of a limited thing today. Raises when the day's limit is reached.
create function private.count_use(who uuid, what text, daily_limit integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  used integer;
begin
  insert into private.usage_counters as c (account_id, day, kind, count)
  values (who, (now() at time zone 'UTC')::date, what, 1)
  on conflict (account_id, day, kind) do update
    set count = c.count + 1
    where c.count < daily_limit
  returning c.count into used;
  if used is null then
    raise exception 'Daily limit reached' using errcode = '54000', hint = 'daily_limit';
  end if;
  return daily_limit - used;
end;
$$;

-- The time zones a meeting may use: the IANA names this database knows, less the ones phones can't
-- use (the posix/ and right/ copies, Factory, localtime, posixrules). A table, because looking a name
-- up in pg_timezone_names reads the zone files each time (about 30 ms a call). Written once here; a
-- zone added to the database later is refused until a migration adds it.
create table private.time_zones (
  name text primary key
);
alter table private.time_zones enable row level security;
insert into private.time_zones (name)
select z.name from pg_catalog.pg_timezone_names z
 where z.name !~ '^(posix|right)/'
   and z.name not in ('Factory', 'localtime', 'posixrules');

-- Makes a meeting (meeting_id null) or changes one of the caller's. Returns its id.
create function public.save_meeting(
  meeting_id uuid,
  title text,
  starts_at timestamptz,
  time_zone text,
  place_name text default null,
  address text default null,
  description text default null,
  notes text default null,
  summary text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.organiser();
  old public.meetings;
  saved uuid;
  new_address text := private.tidy(save_meeting.address);
begin
  if save_meeting.starts_at is null then
    raise exception 'Choose a time' using errcode = '23514', hint = 'starts_at';
  end if;
  if save_meeting.time_zone is null
     or not exists (select 1 from private.time_zones z where z.name = save_meeting.time_zone) then
    raise exception 'Unknown time zone' using errcode = '23514', hint = 'time_zone';
  end if;

  if save_meeting.meeting_id is null then
    if save_meeting.starts_at < now() - interval '1 hour'
       or save_meeting.starts_at > now() + interval '2 years' then
      raise exception 'Choose a time from now on' using errcode = '23514', hint = 'starts_at';
    end if;
    perform private.count_use(me, 'meeting', 5);
    -- A failed check is answered without the row: Postgres would write the whole row (the address,
    -- the link id) into its log with the error. A caught error isn't logged.
    begin
      insert into public.meetings (link_id, organiser_id, title, starts_at, time_zone, place_name,
                                   address, description, notes, summary)
      values (translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', '-_'), me,
              private.tidy(save_meeting.title), save_meeting.starts_at, save_meeting.time_zone,
              private.tidy(save_meeting.place_name), new_address,
              private.tidy(save_meeting.description), private.tidy(save_meeting.notes),
              private.tidy(save_meeting.summary))
      returning id into saved;
    exception when check_violation or not_null_violation then
      raise exception 'Check the details' using errcode = '23514', hint = 'details';
    end;
    return saved;
  end if;

  select * into old from public.meetings m
   where m.id = save_meeting.meeting_id and m.organiser_id = me
   for update;
  if not found then
    raise exception 'Meeting not found' using errcode = 'P0002', hint = 'not_found';
  end if;
  -- A meeting's page closes a day after it starts: from then on it stays as it was.
  if old.starts_at < now() - interval '1 day' then
    raise exception 'This meeting is over' using errcode = '42501', hint = 'past';
  end if;
  if save_meeting.starts_at is distinct from old.starts_at
     and (save_meeting.starts_at < now() - interval '1 hour'
          or save_meeting.starts_at > now() + interval '2 years') then
    raise exception 'Choose a time from now on' using errcode = '23514', hint = 'starts_at';
  end if;

  begin
    update public.meetings m
       set title = private.tidy(save_meeting.title),
           starts_at = save_meeting.starts_at,
           time_zone = save_meeting.time_zone,
           place_name = private.tidy(save_meeting.place_name),
           address = new_address,
           description = private.tidy(save_meeting.description),
           notes = private.tidy(save_meeting.notes),
           summary = private.tidy(save_meeting.summary),
           -- A new address needs a new point: the old one would show the wrong place.
           lat = case when new_address is distinct from old.address then null else m.lat end,
           lng = case when new_address is distinct from old.address then null else m.lng end,
           located_address = case when new_address is distinct from old.address then null else m.located_address end,
           located_at = case when new_address is distinct from old.address then null else m.located_at end,
           updated_at = now()
     where m.id = old.id;
  exception when check_violation or not_null_violation then
    raise exception 'Check the details' using errcode = '23514', hint = 'details';
  end;
  return old.id;
end;
$$;

-- Deletes one of the caller's meetings.
create function public.delete_meeting(meeting_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not rls.session_is_live() then
    raise exception 'Signed out' using errcode = '42501', hint = 'signed_out';
  end if;
  delete from public.meetings m where m.id = delete_meeting.meeting_id and m.organiser_id = me;
  if not found then
    raise exception 'Meeting not found' using errcode = 'P0002', hint = 'not_found';
  end if;
end;
$$;

-- Called by the meeting-ai server function as the person, before it asks the AI: counts one use.
-- Returns how many are left today.
create function public.use_ai()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  return private.count_use(private.organiser(), 'ai', 10);
end;
$$;

-- Called by the locate-meeting server function as the person: the address of one of their meetings
-- to look up, counted as one look-up. Null, and not counted, when there is nothing to look up (no
-- address, or its point is already found).
create function public.begin_locate(meeting_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.organiser();
  found_meeting public.meetings;
begin
  select * into found_meeting from public.meetings m
   where m.id = begin_locate.meeting_id and m.organiser_id = me;
  if not found then
    raise exception 'Meeting not found' using errcode = 'P0002', hint = 'not_found';
  end if;
  if found_meeting.address is null or found_meeting.lat is not null then
    return null;
  end if;
  perform private.count_use(me, 'locate', 20);
  return found_meeting.address;
end;
$$;

-- Called by the locate-meeting server function with the service role, never by the app: saves the
-- point Google found for an address, if the meeting still has that address. Returns whether it did.
create function public.set_meeting_point(meeting_id uuid, for_address text, lat double precision,
                                         lng double precision)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.meetings m
     set lat = set_meeting_point.lat,
         lng = set_meeting_point.lng,
         located_address = m.address,
         located_at = now()
   where m.id = set_meeting_point.meeting_id
     and m.address = set_meeting_point.for_address;
  return found;
end;
$$;

-- Every hour: meetings 30 days after they start, points found 30 days ago (found again when the
-- organiser opens the meeting), and limit counters older than 7 days. Hourly and an hour early, so
-- nothing is kept past its 30 days.
create function private.clean_up_meetings()
returns void
language sql
set search_path = ''
as $$
  delete from public.meetings where starts_at <= now() - interval '29 days 23 hours';
  update public.meetings
     set lat = null, lng = null, located_address = null, located_at = null
   where located_at <= now() - interval '29 days 23 hours';
  delete from private.usage_counters where day < (now() at time zone 'UTC')::date - 7;
$$;

revoke all on function private.tidy(text) from public, anon, authenticated, service_role;
revoke all on function private.organiser() from public, anon, authenticated, service_role;
revoke all on function private.count_use(uuid, text, integer) from public, anon, authenticated, service_role;
revoke all on function private.clean_up_meetings() from public, anon, authenticated, service_role;
revoke all on table private.usage_counters from public, anon, authenticated, service_role;
revoke all on table private.time_zones from public, anon, authenticated, service_role;

revoke all on function public.save_meeting(uuid, text, timestamptz, text, text, text, text, text, text)
  from public, anon, service_role;
grant execute on function public.save_meeting(uuid, text, timestamptz, text, text, text, text, text, text)
  to authenticated;
revoke all on function public.delete_meeting(uuid) from public, anon, service_role;
grant execute on function public.delete_meeting(uuid) to authenticated;
revoke all on function public.use_ai() from public, anon, service_role;
grant execute on function public.use_ai() to authenticated;
revoke all on function public.begin_locate(uuid) from public, anon, service_role;
grant execute on function public.begin_locate(uuid) to authenticated;
revoke all on function public.set_meeting_point(uuid, text, double precision, double precision)
  from public, anon, authenticated;
grant execute on function public.set_meeting_point(uuid, text, double precision, double precision)
  to service_role;

select cron.schedule('clean-up-meetings', '27 * * * *', 'select private.clean_up_meetings()');
