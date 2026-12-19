-- What an organiser likes to do (the owner's decision of 18 December): chosen from a fixed list after
-- signing up, kept with the account, read only by its owner, and used by the app to suggest what to
-- do. Null means never asked; an empty list means asked and skipped. Deleted with the account (the
-- row goes with the Auth user).
--
-- Written only by set_my_interests(), which tidies the list (each value once, sorted) and needs a
-- session that still exists, like renaming. No column grant: the client can't write it directly.
-- It doesn't ask for the current terms (unlike meetings): the list is private and shown to nobody,
-- and an account on older terms must still be able to answer or skip the step that asks for it.

alter table public.accounts add column interests text[];

-- Only the fixed list (the same as src/features/account/interests.ts; a test checks the two match),
-- no empty value, at most 18 values, and a plain one-dimensional list. A null element fails the
-- containment check. Repeats are not refused here: set_my_interests() keeps each value once.
alter table public.accounts add constraint accounts_interests_known check (
  interests <@ array[
    'food', 'coffee', 'cooking', 'party', 'music', 'movies', 'gaming', 'board-games', 'sport',
    'outdoors', 'beach', 'trips', 'study', 'books', 'art', 'photography', 'tech', 'hangouts'
  ]::text[]
  and cardinality(interests) <= 18
  and coalesce(array_ndims(interests), 1) = 1
);

-- Sets the signed-in organiser's interests. Returns nothing; refuses with 42501 (not signed in, an
-- ended session, no account) or 23514 with the hint 'interests' (a value not on the list, or none
-- given, more than 18, or a list of lists, refused before any work on it). A refused value is caught
-- here, so the database log never gets the row (the name with it).
create function public.set_my_interests(interests text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  tidy text[];
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not rls.session_is_live() then
    raise exception 'Signed out' using errcode = '42501', hint = 'signed_out';
  end if;
  if set_my_interests.interests is null then
    raise exception 'Choose your interests, or none' using errcode = '23514', hint = 'interests';
  end if;
  if cardinality(set_my_interests.interests) > 18 or array_ndims(set_my_interests.interests) > 1 then
    raise exception 'Choose from the list' using errcode = '23514', hint = 'interests';
  end if;
  select coalesce(array_agg(distinct i order by i), '{}'::text[]) into tidy
  from unnest(set_my_interests.interests) as i;
  begin
    update public.accounts a set interests = tidy where a.id = me;
  exception when check_violation then
    raise exception 'Not an interest Metz knows' using errcode = '23514', hint = 'interests';
  end;
  if not found then
    raise exception 'No account yet' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.set_my_interests(text[]) from public, anon, service_role;
grant execute on function public.set_my_interests(text[]) to authenticated;
