-- The login service (Supabase Auth) writes network addresses into two of its tables in our database:
--
-- 1. auth.sessions: for each login session (one per phone a person is logged in on), the network (IP)
--    address and the device's "User-Agent" (its type of device or browser), of when the session was
--    made and then of every refresh. A session stays until the person logs out on that phone, logs
--    out everywhere or deletes the account: a phone that is lost or wiped without logging out keeps
--    its row, and so the last address, for as long as the account exists.
-- 2. auth.audit_log_entries.ip_address: the address of some actions (adding a Google account to an
--    existing one, multi-factor sign-in, passkeys), kept as long as that row is.
--
-- The login service only writes these columns; it never reads them to decide anything. Metz needs
-- neither: Supabase's own Auth logs, outside the database, record each request's address for as
-- long as Supabase keeps those logs, which is what the incident plan exports. So two triggers blank
-- them before each row is saved. (auth.mfa_challenges also has an address, and can't be blanked:
-- multi-factor sign-in stays off.)

create function private.drop_address_from_session()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.ip := null;
  new.user_agent := null;
  return new;
end;
$$;

create function private.drop_address_from_sign_in_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- The column can't be null; the login service writes '' when it has no address.
  new.ip_address := '';
  return new;
end;
$$;

revoke all on function private.drop_address_from_session()
  from public, anon, authenticated, service_role;
revoke all on function private.drop_address_from_sign_in_record()
  from public, anon, authenticated, service_role;

-- A refresh writes refreshed_at, user_agent and ip together.
create trigger drop_address_from_session
  before insert or update of ip, user_agent on auth.sessions
  for each row execute function private.drop_address_from_session();

create trigger drop_address_from_sign_in_record
  before insert or update of ip_address on auth.audit_log_entries
  for each row execute function private.drop_address_from_sign_in_record();

-- Addresses already written (sessions and records made before this migration).
update auth.sessions set ip = null, user_agent = null
where ip is not null or user_agent is not null;
update auth.audit_log_entries set ip_address = ''
where ip_address <> '';
