-- Meetings, the owner's asks of 18 December: each meeting gets a kind (8, each shown with an emoji in
-- the app); one short summary replaces the description and the notes, written by the AI and editable
-- by the organiser (summary_by_ai says whether it is still the AI's own words, untouched); and the map
-- point is chosen by the organiser before saving, by tapping the map or from the address. The
-- find-place server function asks Google for either (an address for a point, a point for an address)
-- and counts each look-up here (use_geocoding(), 20 a day); it saves nothing. The server no longer
-- writes points itself: begin_locate() and set_meeting_point() go, and with them the server's use of
-- the service role key for meetings.
-- No real meetings exist yet (no users; only test meetings on local stacks), so the description and
-- the notes are dropped, not moved into the summary.

-- The old save_meeting() and the server's point functions.
drop function public.save_meeting(uuid, text, timestamptz, text, text, text, text, text, text);
drop function public.begin_locate(uuid);
drop function public.set_meeting_point(uuid, text, double precision, double precision);

alter table public.meetings
  drop constraint meetings_trimmed,
  drop constraint meetings_texts_plain,
  drop constraint meetings_point,
  drop column description,
  drop column notes,
  drop column located_address,
  -- What kind of meeting it is. The app shows each with an emoji, and from the look's step 3 a pin.
  add column kind text not null default 'other',
  -- Whether the summary is the AI's own words, untouched: the app shows "Written by AI" only then.
  -- Set by the app, so a changed app could claim it (docs/project/status.md, "Known issues").
  add column summary_by_ai boolean not null default false,
  add constraint meetings_kind check (
    kind in ('food', 'sport', 'study', 'party', 'games', 'outdoors', 'movies', 'other')
  ),
  add constraint meetings_summary_by_ai check (summary is not null or not summary_by_ai),
  -- Trimmed, as private.tidy() leaves them.
  add constraint meetings_trimmed check (
    title = private.tidy(title)
    and place_name is not distinct from private.tidy(place_name)
    and address is not distinct from private.tidy(address)
    and summary is not distinct from private.tidy(summary)
  ),
  -- As before: no control characters but line breaks, nothing that turns the text around, nothing
  -- invisible (see meetings_lines_plain in 20261218174528_meetings.sql).
  add constraint meetings_texts_plain check (
    coalesce(summary, '')
      !~ '[\u0001-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u200b\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]'
  ),
  -- The point and when it was set, both or neither, on the globe. Cleared 30 days after it was set
  -- (Google's limit on keeping the coordinates it gives; clean_up_meetings() below).
  add constraint meetings_point check (
    (lat is null) = (lng is null)
    and (lat is null) = (located_at is null)
    and (lat is null or (lat between -90 and 90 and lng between -180 and 180))
  );

comment on column public.meetings.located_at is
  'When the map point was set: cleared 30 days after (Google''s limit on keeping its coordinates).';

-- Makes a meeting (meeting_id null) or changes one of the caller's. Returns its id. The point is the
-- organiser's choice (both lat and lng, or neither); it keeps the time it was first set while it stays
-- the same, so saving again never stretches Google's 30 days.
create function public.save_meeting(
  meeting_id uuid,
  title text,
  starts_at timestamptz,
  time_zone text,
  kind text default 'other',
  place_name text default null,
  address text default null,
  summary text default null,
  summary_by_ai boolean default false,
  lat double precision default null,
  lng double precision default null,
  keep_point boolean default false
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
  new_summary text := private.tidy(save_meeting.summary);
  -- The point as it is stored, with the time it was set: never a point sent again, which would make
  -- a cleared point come back, or start its 30 days over.
  keep boolean := coalesce(save_meeting.keep_point, false);
begin
  if keep and (save_meeting.lat is not null or save_meeting.lng is not null) then
    raise exception 'Check the details' using errcode = '23514', hint = 'details';
  end if;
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
      insert into public.meetings (link_id, organiser_id, title, starts_at, time_zone, kind,
                                   place_name, address, summary, summary_by_ai, lat, lng, located_at)
      values (translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', '-_'), me,
              private.tidy(save_meeting.title), save_meeting.starts_at, save_meeting.time_zone,
              save_meeting.kind, private.tidy(save_meeting.place_name),
              private.tidy(save_meeting.address), new_summary,
              coalesce(save_meeting.summary_by_ai, false) and new_summary is not null,
              save_meeting.lat, save_meeting.lng,
              case when save_meeting.lat is null and save_meeting.lng is null then null else now() end)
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
           kind = save_meeting.kind,
           place_name = private.tidy(save_meeting.place_name),
           address = private.tidy(save_meeting.address),
           summary = new_summary,
           summary_by_ai = coalesce(save_meeting.summary_by_ai, false) and new_summary is not null,
           lat = case when keep then old.lat else save_meeting.lat end,
           lng = case when keep then old.lng else save_meeting.lng end,
           located_at = case
             when keep then old.located_at
             when save_meeting.lat is null and save_meeting.lng is null then null
             -- A backstop for a client that sends the stored point again in place of keep_point: it
             -- keeps its time. (A point already cleared can't be compared, so it can still be sent
             -- back: see the status page's known issues.)
             when save_meeting.lat = old.lat and save_meeting.lng = old.lng then old.located_at
             else now()
           end,
           updated_at = now()
     where m.id = old.id;
  exception when check_violation or not_null_violation then
    raise exception 'Check the details' using errcode = '23514', hint = 'details';
  end;
  return old.id;
end;
$$;

-- Called by the find-place server function as the person, before it asks Google for a point or an
-- address: counts one look-up. Returns how many are left today.
create function public.use_geocoding()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  return private.count_use(private.organiser(), 'locate', 20);
end;
$$;

-- Every hour: meetings 30 days after they start, points set 30 days ago, and limit counters older
-- than 7 days. Hourly and an hour early, so nothing is kept past its 30 days.
create or replace function private.clean_up_meetings()
returns void
language sql
set search_path = ''
as $$
  delete from public.meetings where starts_at <= now() - interval '29 days 23 hours';
  update public.meetings
     set lat = null, lng = null, located_at = null
   where located_at <= now() - interval '29 days 23 hours';
  delete from private.usage_counters where day < (now() at time zone 'UTC')::date - 7;
$$;

revoke all on function private.clean_up_meetings() from public, anon, authenticated, service_role;
revoke all on function public.save_meeting(uuid, text, timestamptz, text, text, text, text, text,
                                           boolean, double precision, double precision, boolean)
  from public, anon, service_role;
grant execute on function public.save_meeting(uuid, text, timestamptz, text, text, text, text, text,
                                              boolean, double precision, double precision, boolean)
  to authenticated;
revoke all on function public.use_geocoding() from public, anon, service_role;
grant execute on function public.use_geocoding() to authenticated;
