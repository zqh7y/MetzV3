-- Deleting the account: which recent sign-in proves it's the person (after the security reviews of
-- 18 December). Replaces the rule of 20261217222600_google_sign_in.sql:
-- - How the account was made is its first sign-in method: the login service makes it together with
--   the account. Before, any email sign-in counted as "made with an email", also one added later,
--   which only a login service writing past the triggers there could add. Two methods of different
--   kinds made at the same moment, or one with no time, leave it unknown, and nothing proves it.
-- - An account made with Google accepts a Google sign-in while it has only that one Google account
--   (whatever email Google now gives it), or while every sign-in method it has is a Google account
--   with the account's own email, which Google says is verified. Before, it had to have exactly one,
--   so a person whose Google Workspace re-made them (a new Google account, the same address, which
--   the linking check lets in) could never delete their account in the app. With more than one, a
--   Google account with no email, or an unverified one, never counts as the account's own. (Whether
--   Google runs the address, which the linking check also asks, isn't kept, so this can't ask it.)
-- A stolen session still can't delete an account: it would need the password, or a Google account
-- with the account's own email, within the last 5 minutes. The triggers of 20261217222600 stop such a
-- session adding a sign-in method at all; this holds even if they stop running.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  since bigint := extract(epoch from now())::bigint - 300;
  last_password bigint;
  last_google bigint;
  made_with text;
  identity_count bigint;
  all_google boolean;
  all_own_email boolean;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not rls.session_is_live() then
    raise exception 'Signed out' using errcode = '42501', hint = 'signed_out';
  end if;

  -- "oauth" is a sign-in with a provider, and Google is the only one turned on. An emailed code
  -- ("otp") never counts: whoever stole one could use it.
  select max((method ->> 'timestamp')::bigint) filter (where method ->> 'method' = 'password'),
         max((method ->> 'timestamp')::bigint) filter (where method ->> 'method' = 'oauth')
    into last_password, last_google
    from pg_catalog.jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as method;

  -- The kind of the oldest sign-in method; none (null) if methods of two kinds tie for oldest, or if
  -- any has no time (it could be the oldest).
  select case when pg_catalog.count(distinct i.provider) = 1 then pg_catalog.min(i.provider) end
    into made_with
    from auth.identities i
    where i.user_id = me
      and i.created_at = (select pg_catalog.min(f.created_at)
                            from auth.identities f
                            where f.user_id = me);
  if exists (select 1 from auth.identities n where n.user_id = me and n.created_at is null) then
    made_with := null;
  end if;

  -- Each comparison is a plain yes or no before bool_and sees it: bool_and skips nulls, so a Google
  -- account with no email would otherwise pass as the account's own.
  select pg_catalog.count(*),
         coalesce(bool_and(coalesce(i.provider = 'google', false)), false),
         coalesce(bool_and(coalesce(pg_catalog.lower(i.identity_data ->> 'email')
                                    = pg_catalog.lower(u.email)
                                    and i.identity_data -> 'email_verified' = 'true'::jsonb,
                                    false)), false)
    into identity_count, all_google, all_own_email
    from auth.identities i
    join auth.users u on u.id = i.user_id
    where i.user_id = me;

  -- Each side is a plain yes or no: an account with no sign-in method has no made_with (null), and
  -- "not null" would let the deletion through.
  if not (coalesce(made_with = 'email' and last_password >= since, false)
          or coalesce(made_with = 'google' and all_google
                      and (identity_count = 1 or all_own_email)
                      and last_google >= since, false)) then
    -- The app reads only the hint, and asks for whichever proof the account has.
    raise exception 'Sign in again first' using errcode = '42501', hint = 'reauthenticate';
  end if;

  perform private.forget_user(me);
end;
$$;

revoke all on function public.delete_my_account() from public, anon, service_role;
grant execute on function public.delete_my_account() to authenticated;
