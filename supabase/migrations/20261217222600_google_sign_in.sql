-- Signing in with Google (phase 2). The app shows Google's own sheet on the phone, gets an ID token
-- signed by Google, and hands it to Supabase Auth, which checks it with Google's keys (and the nonce)
-- and signs the person in: a session whose "amr" claim says "oauth". Someone new still has to finish
-- signing up (16 or older, the terms, a name: public.create_my_account()), as with an email.
--
-- 1. Minimum data. Google sends the person's name, profile picture and other details with the token,
--    and Supabase Auth copies them into two of its tables (auth.identities.identity_data and
--    auth.users.raw_user_meta_data). Metz needs none of them: it asks for a display name itself.
--    Two triggers keep only what the login service needs (who the provider says this is, the email
--    and whether it is verified) and drop the rest before it is saved, on every sign-in.
-- 2. An account made with Google has no password. Supabase Auth lets any session add a first password
--    without asking for anything else, so whoever stole the session of such an account could give it
--    a password, sign in with it, and delete the account. A trigger refuses a first password unless
--    the account has an email identity: one made by the emailed code of Metz's sign-up (point 4
--    keeps one from being added later). An account made with Google keeps signing in with Google.
-- 3. Deleting the account asks the person to prove it's them again: a password sign-in or, for
--    someone who signs in with Google, a Google sign-in, within the last 5 minutes.
-- 4. Adding a sign-in method to an existing account. Supabase Auth adds a Google account to the
--    Metz account with the same email without telling anyone, for good (removing it needs manual
--    linking, which is off), and a Google sign-in may then delete the account. It also lets any
--    session add a Google account of its choice ("link_identity" on the ID-token sign-in, even with
--    manual linking off), so whoever stole a session could add their own Google account, sign in with
--    it and delete the account. And it may add an email sign-in to an account made with Google, when
--    its email is changed. So, once someone's email is confirmed, the only sign-in method that can
--    be added to their account is a Google account with that same email, confirmed by Google, and
--    one Google vouches for: Google only vouches for an email it hosts, a Gmail address or one of a
--    Google Workspace organisation (the token then says "hd", the organisation's domain). A Google
--    account made with any other email (a work or internet provider's address) may belong to someone
--    who no longer has that inbox. Anything else is refused, and the person logs in the way they
--    signed up. While nobody has confirmed the email yet, Supabase Auth's own rule applies: the
--    unconfirmed methods are removed when a confirmed one is added.
-- 5. The login service also copies the person's name from Google into each row of its audit log
--    ("actor_name"), and keeps any "full_name" a session sets for itself the same way. A trigger
--    drops it before the row is saved. (Supabase's own Auth logs, outside the database, keep it for
--    as long as Supabase keeps those logs: the privacy policy says so.)

-- The keys a provider's data keeps; everything else is dropped. Shared by both triggers.
create function private.minimum_identity_data(data jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(pg_catalog.jsonb_object_agg(key, value), '{}'::jsonb)
  from pg_catalog.jsonb_each(coalesce(data, '{}'::jsonb))
  where key in ('iss', 'sub', 'provider_id', 'email', 'email_verified', 'phone_verified');
$$;

-- These run as the login service's own database role (supabase_auth_admin), which writes the two
-- tables. Security definer, so that role needs nothing in the private schema; each only changes the
-- row being written.
create function private.keep_minimum_identity_data()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.identity_data := private.minimum_identity_data(new.identity_data);
  return new;
end;
$$;

create function private.keep_minimum_user_metadata()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.raw_user_meta_data := private.minimum_identity_data(new.raw_user_meta_data);
  return new;
end;
$$;

-- Whether Google vouches for the email of this identity data (as the login service writes it, before
-- the trigger above drops the rest): a Gmail address, or a Google Workspace one ("hd").
create function private.google_vouches_for_email(data jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce((data ->> 'email_verified')::boolean, false)
     and (pg_catalog.lower(data ->> 'email') like '%@gmail.com'
          or pg_catalog.lower(data ->> 'email') like '%@googlemail.com'
          or coalesce(data -> 'custom_claims' ->> 'hd', '') <> '');
$$;

-- Runs before keep_minimum_identity_data (triggers run in the order of their names), so it still sees
-- "hd". A person's first sign-in method is always allowed, and any while their email is unconfirmed;
-- after that, only a Google account with the account's own email that Google vouches for (point 4).
create function private.check_added_sign_in_method()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_email text;
  confirmed boolean;
begin
  if not exists (select 1 from auth.identities i where i.user_id = new.user_id) then
    return new;
  end if;

  select pg_catalog.lower(u.email),
         u.email_confirmed_at is not null or u.phone_confirmed_at is not null
    into account_email, confirmed
    from auth.users u
    where u.id = new.user_id;

  if not coalesce(confirmed, false) then
    return new;
  end if;

  if new.provider = 'google'
     and pg_catalog.lower(new.identity_data ->> 'email') = account_email
     and private.google_vouches_for_email(new.identity_data) then
    return new;
  end if;

  raise exception 'This email already has a Metz account' using errcode = '42501';
end;
$$;

create function private.drop_name_from_sign_in_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.payload is not null and new.payload::jsonb ? 'actor_name' then
    new.payload := (new.payload::jsonb - 'actor_name')::json;
  end if;
  return new;
end;
$$;

create function private.refuse_first_password_without_email_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(old.encrypted_password, '') = ''
     and coalesce(new.encrypted_password, '') <> ''
     and not exists (
       select 1 from auth.identities i where i.user_id = new.id and i.provider = 'email'
     ) then
    raise exception 'This account signs in with Google' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function private.minimum_identity_data(jsonb)
  from public, anon, authenticated, service_role;
revoke all on function private.keep_minimum_identity_data()
  from public, anon, authenticated, service_role;
revoke all on function private.keep_minimum_user_metadata()
  from public, anon, authenticated, service_role;
revoke all on function private.refuse_first_password_without_email_identity()
  from public, anon, authenticated, service_role;
revoke all on function private.google_vouches_for_email(jsonb)
  from public, anon, authenticated, service_role;
revoke all on function private.check_added_sign_in_method()
  from public, anon, authenticated, service_role;
revoke all on function private.drop_name_from_sign_in_record()
  from public, anon, authenticated, service_role;

-- "check_…" sorts before "keep_…": see check_added_sign_in_method().
create trigger check_added_sign_in_method
  before insert on auth.identities
  for each row execute function private.check_added_sign_in_method();

create trigger keep_minimum_identity_data
  before insert or update of identity_data on auth.identities
  for each row execute function private.keep_minimum_identity_data();

create trigger keep_minimum_user_metadata
  before insert or update of raw_user_meta_data on auth.users
  for each row execute function private.keep_minimum_user_metadata();

create trigger refuse_first_password_without_email_identity
  before update of encrypted_password on auth.users
  for each row execute function private.refuse_first_password_without_email_identity();

create trigger drop_name_from_sign_in_record
  before insert or update of payload on auth.audit_log_entries
  for each row execute function private.drop_name_from_sign_in_record();

-- Names already written (a Google sign-in before this migration, on a stack that had one).
update auth.audit_log_entries
set payload = (payload::jsonb - 'actor_name')::json
where payload::jsonb ? 'actor_name';

-- Deleting the account: only from a session that still exists, and within 5 minutes of signing in
-- the way the account was made, so a stolen session alone can't delete an account:
-- - with the password, for an account made with an email (it has an email identity, made by the
--   emailed code of Metz's sign-up);
-- - with Google, for an account made with Google: its one and only sign-in method.
-- The triggers above already stop a stolen session from adding a password or another Google account
-- to an account. This checks again, so that the session still can't delete the account if those
-- triggers ever stop running (a hosted project that refuses them, or a login service that adds
-- sign-in methods another way): a Google account added to an account made with an email, or a second
-- one added to an account made with Google, can't delete it, nor can a password added to an account
-- made with Google.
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
  made_with_email boolean;
  made_with_google boolean;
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

  select coalesce(bool_or(i.provider = 'email'), false),
         count(*) = 1 and coalesce(bool_and(i.provider = 'google'), false)
    into made_with_email, made_with_google
    from auth.identities i
    where i.user_id = me;

  if not ((made_with_email and coalesce(last_password >= since, false))
          or (made_with_google and coalesce(last_google >= since, false))) then
    -- The app reads only the hint, and asks for whichever proof the account has.
    raise exception 'Sign in again first' using errcode = '42501', hint = 'reauthenticate';
  end if;

  perform private.forget_user(me);
end;
$$;

revoke all on function public.delete_my_account() from public, anon, service_role;
grant execute on function public.delete_my_account() to authenticated;
