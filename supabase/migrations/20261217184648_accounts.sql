-- Organiser accounts (phase 2). Signing up is two steps:
--   1. Supabase Auth: the email is confirmed with a code, then the app sets the chosen password and
--      signs in with it. That gives a session, but no account yet: without a row in public.accounts
--      the person can do nothing in Metz.
--   2. public.create_my_account(): the database checks the date of birth (16 or older), the terms
--      version and the display name, and adds the account row. The date of birth is checked and
--      never stored, here or in Supabase Auth (which copies sign-up data into two of its own tables,
--      so it is not sent there at all).
-- Sign-ups that never finish step 2 are deleted after a day (private.delete_unfinished_sign_ups()),
-- and at once if the person is under 16.
-- Deleting an account deletes the Auth user and everything that belongs to it (private.forget_user());
-- the Auth audit log's rows about it go the following night; the rows of what a refused under-16 did,
-- within minutes (private.delete_sign_in_records_of_deleted_users() and the functions around it).
-- The app checks the same rules first (src/features/account/rules.ts); these are the checks that
-- can't be skipped.

-- Functions (and one queue) only the database itself uses. Not exposed by the Data API
-- (supabase/config.jsonc lists only public and graphql_public), and no API role may use the schema.
create schema private;
revoke all on schema private from public;

-- Functions that row level security policies call. A policy runs as the API role, so that role must
-- be able to use the schema and execute what is in it. Not exposed by the Data API either: nothing
-- here can be called directly from the app.
create schema rls;
revoke all on schema rls from public;
grant usage on schema rls to authenticated;

-- Whether the request's session still exists. Logging out, "log out everywhere" and a password change
-- delete sessions at once, but an access token keeps working until it expires (up to an hour), so
-- what changes data checks the session itself. Security definer: the API roles can't read
-- auth.sessions. It tells the caller only whether their own session exists.
create function rls.session_is_live()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.sessions s
    where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      and s.user_id = auth.uid()
  )
$$;

revoke all on function rls.session_is_live() from public, anon, service_role;
grant execute on function rls.session_is_live() to authenticated;

-- The version of the terms of service and community guidelines that sign-up must accept: the date in
-- their "Last updated" line. Change it in a new migration whenever either document changes, together
-- with TERMS_VERSION in src/features/account/rules.ts (a test compares the three).
create function private.current_terms_version()
returns text
language sql
immutable
set search_path = ''
as $$ select '2026-12-17' $$;

create table public.accounts (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  -- Which terms were accepted, and when. Written by create_my_account() only.
  terms_version text not null,
  terms_accepted_at timestamptz not null default now(),
  -- When the person said they were 16 or older. The date of birth itself is not kept.
  age_confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint accounts_display_name_length check (char_length(display_name) between 1 and 40),
  -- No space at the start or the end. The spaces are listed (the ones JavaScript's trim() removes)
  -- instead of \s, whose meaning depends on the database's locale.
  constraint accounts_display_name_trimmed check (
    display_name !~ '^[\t\n\u000b\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]|[\t\n\u000b\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]$'
  ),
  -- No control characters, no invisible or direction-changing characters (Unicode's format
  -- characters and every other default-ignorable one but the two variation selectors emoji use), and
  -- none that show as a blank (Hangul fillers, the blank braille pattern, private-use characters,
  -- Unicode's 66 non-characters): they could disguise what the name says, or make it look empty.
  -- Unassigned characters in the ranges Unicode keeps for invisible ones are refused too; other
  -- unassigned characters are allowed: a phone shows them as a visible box, and refusing them would
  -- refuse new emoji until this list is updated. When Babel's Unicode data adds an invisible
  -- character, a test fails until it is added here. The same list as src/features/account/rules.ts,
  -- and a test checks every character against both.
  constraint accounts_display_name_plain check (
    display_name !~ '[\u0001-\u001f\u007f-\u009f\u00ad\u034f\u0600-\u0605\u061c\u06dd\u070f\u0890-\u0891\u08e2\u115f-\u1160\u17b4-\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u2800\u3164\ue000-\uf8ff\ufdd0-\ufdef\ufe00-\ufe0d\ufeff\uffa0\ufff0-\ufffb\ufffe-\uffff\U000110bd\U000110cd\U00013430-\U0001343f\U0001bca0-\U0001bca3\U0001d173-\U0001d17a\U0001fffe-\U0001ffff\U0002fffe-\U0002ffff\U0003fffe-\U0003ffff\U0004fffe-\U0004ffff\U0005fffe-\U0005ffff\U0006fffe-\U0006ffff\U0007fffe-\U0007ffff\U0008fffe-\U0008ffff\U0009fffe-\U0009ffff\U000afffe-\U000affff\U000bfffe-\U000bffff\U000cfffe-\U000cffff\U000dfffe-\U000dffff\U000e0000-\U000e0fff\U000efffe-\U000effff\U000f0000-\U0010ffff]'
  ),
  -- A combining mark (an accent, a vowel sign, a variation selector) sits on the character before it:
  -- none at the start, where it has nothing to sit on, and at most 4 in a row, so marks can't pile up
  -- over other text. The list is Unicode's combining marks (General Category M) from the Unicode data
  -- Babel compiles the app's \p{M} with (Unicode 18; scripts/unicode-marks.mjs prints it), so it is the
  -- same as src/features/account/rules.ts; a test checks every character against both.
  constraint accounts_display_name_marks check (
    display_name !~ '^[\u0300-\u036f\u0483-\u0489\u0591-\u05bd\u05bf\u05c1-\u05c2\u05c4-\u05c5\u05c7-\u05c9\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7-\u06e8\u06ea-\u06ed\u0711\u0730-\u074a\u07a6-\u07b0\u07eb-\u07f3\u07fd\u0816-\u0819\u081b-\u0823\u0825-\u0827\u0829-\u082d\u0859-\u085b\u0897-\u089f\u08ca-\u08e1\u08e3-\u0903\u093a-\u093c\u093e-\u094f\u0951-\u0957\u0962-\u0963\u0981-\u0983\u09bc\u09be-\u09c4\u09c7-\u09c8\u09cb-\u09cd\u09d7\u09e2-\u09e3\u09fe\u0a01-\u0a03\u0a3c\u0a3e-\u0a42\u0a47-\u0a48\u0a4b-\u0a4d\u0a51\u0a70-\u0a71\u0a75\u0a81-\u0a83\u0abc\u0abe-\u0ac5\u0ac7-\u0ac9\u0acb-\u0acd\u0ae2-\u0ae3\u0afa-\u0aff\u0b01-\u0b03\u0b3c\u0b3e-\u0b44\u0b47-\u0b48\u0b4b-\u0b4d\u0b53-\u0b57\u0b62-\u0b63\u0b82\u0bbe-\u0bc2\u0bc6-\u0bc8\u0bca-\u0bcd\u0bd7\u0c00-\u0c04\u0c3c\u0c3e-\u0c44\u0c46-\u0c48\u0c4a-\u0c4d\u0c55-\u0c56\u0c62-\u0c63\u0c81-\u0c83\u0cbc\u0cbe-\u0cc4\u0cc6-\u0cc8\u0cca-\u0ccd\u0cd5-\u0cd6\u0ce2-\u0ce3\u0cf3\u0d00-\u0d03\u0d3b-\u0d3c\u0d3e-\u0d44\u0d46-\u0d48\u0d4a-\u0d4d\u0d57\u0d62-\u0d63\u0d81-\u0d83\u0dca\u0dcf-\u0dd4\u0dd6\u0dd8-\u0ddf\u0df2-\u0df3\u0e31\u0e34-\u0e3a\u0e47-\u0e4e\u0eb1\u0eb4-\u0ebc\u0ec8-\u0ece\u0f18-\u0f19\u0f35\u0f37\u0f39\u0f3e-\u0f3f\u0f71-\u0f84\u0f86-\u0f87\u0f8d-\u0f97\u0f99-\u0fbc\u0fc6\u102b-\u103e\u1056-\u1059\u105e-\u1060\u1062-\u1064\u1067-\u106d\u1071-\u1074\u1082-\u108d\u108f\u109a-\u109d\u135d-\u135f\u1712-\u1715\u1732-\u1734\u1752-\u1753\u1772-\u1773\u17b4-\u17d3\u17dd\u180b-\u180d\u180f\u1885-\u1886\u18a9\u1920-\u192b\u1930-\u193b\u1a17-\u1a1b\u1a55-\u1a5e\u1a60-\u1a7c\u1a7f\u1ab0-\u1af0\u1b00-\u1b04\u1b34-\u1b44\u1b6b-\u1b73\u1b80-\u1b82\u1ba1-\u1bad\u1be6-\u1bf3\u1c24-\u1c37\u1cd0-\u1cd2\u1cd4-\u1ce8\u1ced\u1cf4\u1cf7-\u1cf9\u1dc0-\u1dff\u20d0-\u20f0\u2cef-\u2cf1\u2d7f\u2de0-\u2dff\u302a-\u302f\u3099-\u309a\ua66f-\ua672\ua674-\ua67d\ua69e-\ua69f\ua6f0-\ua6f1\ua802\ua806\ua80b\ua823-\ua827\ua82c\ua880-\ua881\ua8b4-\ua8c5\ua8e0-\ua8f1\ua8ff\ua926-\ua92d\ua947-\ua953\ua980-\ua983\ua9b3-\ua9c0\ua9e5\uaa29-\uaa36\uaa43\uaa4c-\uaa4d\uaa7b-\uaa7d\uaab0\uaab2-\uaab4\uaab7-\uaab8\uaabe-\uaabf\uaac1\uaaeb-\uaaef\uaaf5-\uaaf6\uabe3-\uabea\uabec-\uabed\ufb1e\ufe00-\ufe0f\ufe20-\ufe2f\U000101fd\U000102e0\U00010376-\U0001037a\U00010a01-\U00010a03\U00010a05-\U00010a06\U00010a0c-\U00010a0f\U00010a38-\U00010a3a\U00010a3f\U00010ae5-\U00010ae6\U00010d24-\U00010d27\U00010d69-\U00010d6d\U00010eab-\U00010eac\U00010ecb-\U00010ecf\U00010ef0-\U00010eff\U00010f46-\U00010f50\U00010f82-\U00010f85\U00011000-\U00011002\U00011038-\U00011046\U00011070\U00011073-\U00011074\U0001107f-\U00011082\U000110b0-\U000110ba\U000110c2\U00011100-\U00011102\U00011127-\U00011134\U00011145-\U00011146\U00011173\U00011180-\U00011182\U000111b3-\U000111c0\U000111c9-\U000111cc\U000111ce-\U000111cf\U0001122c-\U00011237\U0001123e\U00011241\U000112df-\U000112ea\U00011300-\U00011303\U0001133b-\U0001133c\U0001133e-\U00011344\U00011347-\U00011348\U0001134b-\U0001134d\U00011357\U00011362-\U00011363\U00011366-\U0001136c\U00011370-\U00011374\U000113b8-\U000113c0\U000113c2\U000113c5\U000113c7-\U000113ca\U000113cc-\U000113d0\U000113d2\U000113e1-\U000113e2\U00011435-\U00011446\U0001145e\U000114b0-\U000114c3\U000115af-\U000115b5\U000115b8-\U000115c0\U000115dc-\U000115dd\U00011630-\U00011640\U000116ab-\U000116b7\U0001171d-\U0001172b\U0001182c-\U0001183a\U00011930-\U00011935\U00011937-\U00011938\U0001193b-\U0001193e\U00011940\U00011942-\U00011943\U000119d1-\U000119d7\U000119da-\U000119e0\U000119e4\U00011a01-\U00011a0a\U00011a33-\U00011a39\U00011a3b-\U00011a3e\U00011a47\U00011a51-\U00011a5b\U00011a8a-\U00011a99\U00011b60-\U00011b67\U00011c2f-\U00011c36\U00011c38-\U00011c3f\U00011c92-\U00011ca7\U00011ca9-\U00011cb6\U00011d31-\U00011d36\U00011d3a\U00011d3c-\U00011d3d\U00011d3f-\U00011d45\U00011d47\U00011d8a-\U00011d8e\U00011d90-\U00011d91\U00011d93-\U00011d97\U00011df0\U00011ef3-\U00011ef6\U00011f00-\U00011f01\U00011f03\U00011f34-\U00011f3a\U00011f3e-\U00011f42\U00011f5a\U00013440\U00013447-\U00013455\U0001611e-\U0001612f\U00016af0-\U00016af4\U00016b30-\U00016b36\U00016f4f\U00016f51-\U00016f87\U00016f8f-\U00016f92\U00016fe4\U00016ff0-\U00016ff1\U0001bc9d-\U0001bc9e\U0001cf00-\U0001cf2d\U0001cf30-\U0001cf46\U0001d127-\U0001d128\U0001d165-\U0001d169\U0001d16d-\U0001d172\U0001d17b-\U0001d182\U0001d185-\U0001d18b\U0001d1aa-\U0001d1ad\U0001d242-\U0001d244\U0001d250-\U0001d252\U0001d25b-\U0001d25c\U0001d25f\U0001d280-\U0001d281\U0001da00-\U0001da36\U0001da3b-\U0001da6c\U0001da75\U0001da84\U0001da9b-\U0001da9f\U0001daa1-\U0001daaf\U0001e000-\U0001e006\U0001e008-\U0001e018\U0001e01b-\U0001e021\U0001e023-\U0001e024\U0001e026-\U0001e02a\U0001e08f\U0001e130-\U0001e136\U0001e2ae\U0001e2ec-\U0001e2ef\U0001e4ec-\U0001e4ef\U0001e5ee-\U0001e5ef\U0001e6e3\U0001e6e6\U0001e6ee-\U0001e6ef\U0001e6f5\U0001e8d0-\U0001e8d6\U0001e944-\U0001e94a\U000e0100-\U000e01ef]|[\u0300-\u036f\u0483-\u0489\u0591-\u05bd\u05bf\u05c1-\u05c2\u05c4-\u05c5\u05c7-\u05c9\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7-\u06e8\u06ea-\u06ed\u0711\u0730-\u074a\u07a6-\u07b0\u07eb-\u07f3\u07fd\u0816-\u0819\u081b-\u0823\u0825-\u0827\u0829-\u082d\u0859-\u085b\u0897-\u089f\u08ca-\u08e1\u08e3-\u0903\u093a-\u093c\u093e-\u094f\u0951-\u0957\u0962-\u0963\u0981-\u0983\u09bc\u09be-\u09c4\u09c7-\u09c8\u09cb-\u09cd\u09d7\u09e2-\u09e3\u09fe\u0a01-\u0a03\u0a3c\u0a3e-\u0a42\u0a47-\u0a48\u0a4b-\u0a4d\u0a51\u0a70-\u0a71\u0a75\u0a81-\u0a83\u0abc\u0abe-\u0ac5\u0ac7-\u0ac9\u0acb-\u0acd\u0ae2-\u0ae3\u0afa-\u0aff\u0b01-\u0b03\u0b3c\u0b3e-\u0b44\u0b47-\u0b48\u0b4b-\u0b4d\u0b53-\u0b57\u0b62-\u0b63\u0b82\u0bbe-\u0bc2\u0bc6-\u0bc8\u0bca-\u0bcd\u0bd7\u0c00-\u0c04\u0c3c\u0c3e-\u0c44\u0c46-\u0c48\u0c4a-\u0c4d\u0c55-\u0c56\u0c62-\u0c63\u0c81-\u0c83\u0cbc\u0cbe-\u0cc4\u0cc6-\u0cc8\u0cca-\u0ccd\u0cd5-\u0cd6\u0ce2-\u0ce3\u0cf3\u0d00-\u0d03\u0d3b-\u0d3c\u0d3e-\u0d44\u0d46-\u0d48\u0d4a-\u0d4d\u0d57\u0d62-\u0d63\u0d81-\u0d83\u0dca\u0dcf-\u0dd4\u0dd6\u0dd8-\u0ddf\u0df2-\u0df3\u0e31\u0e34-\u0e3a\u0e47-\u0e4e\u0eb1\u0eb4-\u0ebc\u0ec8-\u0ece\u0f18-\u0f19\u0f35\u0f37\u0f39\u0f3e-\u0f3f\u0f71-\u0f84\u0f86-\u0f87\u0f8d-\u0f97\u0f99-\u0fbc\u0fc6\u102b-\u103e\u1056-\u1059\u105e-\u1060\u1062-\u1064\u1067-\u106d\u1071-\u1074\u1082-\u108d\u108f\u109a-\u109d\u135d-\u135f\u1712-\u1715\u1732-\u1734\u1752-\u1753\u1772-\u1773\u17b4-\u17d3\u17dd\u180b-\u180d\u180f\u1885-\u1886\u18a9\u1920-\u192b\u1930-\u193b\u1a17-\u1a1b\u1a55-\u1a5e\u1a60-\u1a7c\u1a7f\u1ab0-\u1af0\u1b00-\u1b04\u1b34-\u1b44\u1b6b-\u1b73\u1b80-\u1b82\u1ba1-\u1bad\u1be6-\u1bf3\u1c24-\u1c37\u1cd0-\u1cd2\u1cd4-\u1ce8\u1ced\u1cf4\u1cf7-\u1cf9\u1dc0-\u1dff\u20d0-\u20f0\u2cef-\u2cf1\u2d7f\u2de0-\u2dff\u302a-\u302f\u3099-\u309a\ua66f-\ua672\ua674-\ua67d\ua69e-\ua69f\ua6f0-\ua6f1\ua802\ua806\ua80b\ua823-\ua827\ua82c\ua880-\ua881\ua8b4-\ua8c5\ua8e0-\ua8f1\ua8ff\ua926-\ua92d\ua947-\ua953\ua980-\ua983\ua9b3-\ua9c0\ua9e5\uaa29-\uaa36\uaa43\uaa4c-\uaa4d\uaa7b-\uaa7d\uaab0\uaab2-\uaab4\uaab7-\uaab8\uaabe-\uaabf\uaac1\uaaeb-\uaaef\uaaf5-\uaaf6\uabe3-\uabea\uabec-\uabed\ufb1e\ufe00-\ufe0f\ufe20-\ufe2f\U000101fd\U000102e0\U00010376-\U0001037a\U00010a01-\U00010a03\U00010a05-\U00010a06\U00010a0c-\U00010a0f\U00010a38-\U00010a3a\U00010a3f\U00010ae5-\U00010ae6\U00010d24-\U00010d27\U00010d69-\U00010d6d\U00010eab-\U00010eac\U00010ecb-\U00010ecf\U00010ef0-\U00010eff\U00010f46-\U00010f50\U00010f82-\U00010f85\U00011000-\U00011002\U00011038-\U00011046\U00011070\U00011073-\U00011074\U0001107f-\U00011082\U000110b0-\U000110ba\U000110c2\U00011100-\U00011102\U00011127-\U00011134\U00011145-\U00011146\U00011173\U00011180-\U00011182\U000111b3-\U000111c0\U000111c9-\U000111cc\U000111ce-\U000111cf\U0001122c-\U00011237\U0001123e\U00011241\U000112df-\U000112ea\U00011300-\U00011303\U0001133b-\U0001133c\U0001133e-\U00011344\U00011347-\U00011348\U0001134b-\U0001134d\U00011357\U00011362-\U00011363\U00011366-\U0001136c\U00011370-\U00011374\U000113b8-\U000113c0\U000113c2\U000113c5\U000113c7-\U000113ca\U000113cc-\U000113d0\U000113d2\U000113e1-\U000113e2\U00011435-\U00011446\U0001145e\U000114b0-\U000114c3\U000115af-\U000115b5\U000115b8-\U000115c0\U000115dc-\U000115dd\U00011630-\U00011640\U000116ab-\U000116b7\U0001171d-\U0001172b\U0001182c-\U0001183a\U00011930-\U00011935\U00011937-\U00011938\U0001193b-\U0001193e\U00011940\U00011942-\U00011943\U000119d1-\U000119d7\U000119da-\U000119e0\U000119e4\U00011a01-\U00011a0a\U00011a33-\U00011a39\U00011a3b-\U00011a3e\U00011a47\U00011a51-\U00011a5b\U00011a8a-\U00011a99\U00011b60-\U00011b67\U00011c2f-\U00011c36\U00011c38-\U00011c3f\U00011c92-\U00011ca7\U00011ca9-\U00011cb6\U00011d31-\U00011d36\U00011d3a\U00011d3c-\U00011d3d\U00011d3f-\U00011d45\U00011d47\U00011d8a-\U00011d8e\U00011d90-\U00011d91\U00011d93-\U00011d97\U00011df0\U00011ef3-\U00011ef6\U00011f00-\U00011f01\U00011f03\U00011f34-\U00011f3a\U00011f3e-\U00011f42\U00011f5a\U00013440\U00013447-\U00013455\U0001611e-\U0001612f\U00016af0-\U00016af4\U00016b30-\U00016b36\U00016f4f\U00016f51-\U00016f87\U00016f8f-\U00016f92\U00016fe4\U00016ff0-\U00016ff1\U0001bc9d-\U0001bc9e\U0001cf00-\U0001cf2d\U0001cf30-\U0001cf46\U0001d127-\U0001d128\U0001d165-\U0001d169\U0001d16d-\U0001d172\U0001d17b-\U0001d182\U0001d185-\U0001d18b\U0001d1aa-\U0001d1ad\U0001d242-\U0001d244\U0001d250-\U0001d252\U0001d25b-\U0001d25c\U0001d25f\U0001d280-\U0001d281\U0001da00-\U0001da36\U0001da3b-\U0001da6c\U0001da75\U0001da84\U0001da9b-\U0001da9f\U0001daa1-\U0001daaf\U0001e000-\U0001e006\U0001e008-\U0001e018\U0001e01b-\U0001e021\U0001e023-\U0001e024\U0001e026-\U0001e02a\U0001e08f\U0001e130-\U0001e136\U0001e2ae\U0001e2ec-\U0001e2ef\U0001e4ec-\U0001e4ef\U0001e5ee-\U0001e5ef\U0001e6e3\U0001e6e6\U0001e6ee-\U0001e6ef\U0001e6f5\U0001e8d0-\U0001e8d6\U0001e944-\U0001e94a\U000e0100-\U000e01ef]{5}'
  ),
  constraint accounts_terms_version_format check (terms_version ~ '^\d{4}-\d{2}-\d{2}$')
);

alter table public.accounts enable row level security;

-- An organiser reads their own account and changes their display name. Nothing else: no insert
-- (create_my_account() adds the row), no delete (delete_my_account() deletes the Auth user), and no
-- other column can be changed.
grant select on public.accounts to authenticated;
grant update (display_name) on public.accounts to authenticated;

create policy "organisers read their own account" on public.accounts
  for select to authenticated
  using (id = (select auth.uid()));

-- Renaming also needs a session that still exists: an ended one (logged out, or replaced by a password
-- change) changes nothing. Reading doesn't: the row is the person's own, and the app needs it to tell an
-- unfinished sign-up from a finished one.
create policy "organisers rename themselves" on public.accounts
  for update to authenticated
  using (id = (select auth.uid()) and (select rls.session_is_live()))
  with check (id = (select auth.uid()));

-- Deletes a person's Auth user, and with it (on delete cascade) their account row, sessions, sign-in
-- methods and pending codes. The Auth audit log's rows about them keep their email address and have no
-- foreign key to be deleted with: private.delete_sign_in_records_of_deleted_users() deletes them the
-- following night (here, each deletion would have to read the whole log). Called only by the
-- functions below, never by the API.
create function private.forget_user(who uuid)
returns void
language sql
set search_path = ''
as $$
  delete from auth.users where id = who;
$$;

-- Who was refused for being under 16 (create_my_account), so a job deletes the audit log's rows of what
-- they did within minutes: their random id and when their sign-up started, kept only until that job
-- runs (a few minutes). Never their email.
create table private.sign_in_record_deletions (
  who uuid primary key,
  signed_up_at timestamptz not null,
  requested_at timestamptz not null default now()
);
alter table private.sign_in_record_deletions enable row level security;

-- Step 2 of signing up, for a signed-in person whose email is confirmed and who has no account yet.
-- Refuses an old or missing terms version and an invalid display name (the table's checks). Someone
-- under 16 gets 'too_young', and their sign-up is deleted at once; the login service's audit log rows
-- of what they did within minutes (private.delete_sign_in_records_of_refused_sign_ups, below), so
-- nothing they did is kept. The app remembers the refusal on the phone; the database can't tell a
-- second try with another date: the age is the person's own statement, as in every app. Returns
-- 'created' otherwise. The timestamps are the database's, not the app's.
create function public.create_my_account(birth_date date, terms_version text, display_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  -- Today's date in the earliest time zone (UTC+14), so nobody is refused on their 16th birthday
  -- because it is still the day before in UTC. The app uses the phone's own date, which is never
  -- later than this one.
  today date := (now() at time zone 'Etc/GMT-14')::date;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not rls.session_is_live() then
    raise exception 'Signed out' using errcode = '42501', hint = 'signed_out';
  end if;
  if not exists (
    select 1 from auth.users u where u.id = me and u.email_confirmed_at is not null
  ) then
    raise exception 'Confirm your email first' using errcode = '42501';
  end if;
  if exists (select 1 from public.accounts a where a.id = me) then
    raise exception 'This account already exists' using errcode = '23505';
  end if;
  if birth_date is null or birth_date < date '1900-01-01' or birth_date > today then
    raise exception 'The date of birth is not possible' using errcode = '23514', hint = 'birth_date';
  end if;
  if birth_date > (today - interval '16 years')::date then
    -- The audit rows of what they did keep the email: a job deletes them within minutes. Not here:
    -- that reads the whole log, which could outlast the API's time limit (8 seconds) once it is large,
    -- and undo the refusal. (The same id refused twice before the job runs: the earlier start, the
    -- later refusal.)
    insert into private.sign_in_record_deletions as q (who, signed_up_at)
    select u.id, coalesce(u.created_at, now()) from auth.users u where u.id = me
    on conflict (who) do update
      set signed_up_at = least(q.signed_up_at, excluded.signed_up_at),
          requested_at = excluded.requested_at;
    perform private.forget_user(me);
    return 'too_young';
  end if;
  if terms_version is distinct from private.current_terms_version() then
    raise exception 'Accept the current terms first' using errcode = '23514', hint = 'terms';
  end if;

  insert into public.accounts (id, display_name, terms_version)
  values (me, create_my_account.display_name, create_my_account.terms_version);
  return 'created';
end;
$$;

revoke all on function public.create_my_account(date, text, text) from public, anon, service_role;
grant execute on function public.create_my_account(date, text, text) to authenticated;

-- Deletes the signed-in organiser's account: everything private.forget_user() deletes. Only within
-- 5 minutes of signing in with their password, so a stolen session alone can't delete an account: the
-- app asks for the password again first. And only from a session that still exists.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  last_password_sign_in bigint;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not rls.session_is_live() then
    raise exception 'Signed out' using errcode = '42501', hint = 'signed_out';
  end if;

  select max((method ->> 'timestamp')::bigint)
    into last_password_sign_in
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as method
    where method ->> 'method' = 'password';

  if last_password_sign_in is null
     or last_password_sign_in < extract(epoch from now())::bigint - 300 then
    raise exception 'Confirm your password first' using errcode = '42501', hint = 'reauthenticate';
  end if;

  perform private.forget_user(me);
end;
$$;

revoke all on function public.delete_my_account() from public, anon, service_role;
grant execute on function public.delete_my_account() to authenticated;

-- Deletes sign-ups that never became accounts (step 2 never done) a day after they started: an email
-- and password with no account are kept no longer than that. Run daily by pg_cron, below.
-- Every Auth user without an account row counts: a staff account added later (moderators, phase 6)
-- needs an exception here, or it is deleted the next night.
create function private.delete_unfinished_sign_ups()
returns integer
language sql
security definer
set search_path = ''
as $$
  with deleted as (
    delete from auth.users u
    where u.created_at < now() - interval '1 day'
      and not exists (select 1 from public.accounts a where a.id = u.id)
    returning 1
  )
  select count(*)::integer from deleted
$$;

-- The two clean-ups of the Auth audit log below take turns (a lock held until the end of their
-- transaction): run at the same moment, they could lock the same rows in opposite orders.
-- Deletes from the Auth audit log the rows of what a person did (actor_id is theirs, actor_username
-- their email) once they no longer have an Auth user (deleted accounts, refused and unfinished
-- sign-ups). Leaves alone what the service did with the secret key (actor_id all zeros): see below.
-- Returns how many rows were deleted.
create function private.delete_own_sign_in_records_of_deleted_users()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(4210172001);
  delete from auth.audit_log_entries e
  where e.payload ->> 'actor_id' is not null
    and e.payload ->> 'actor_id' <> '00000000-0000-0000-0000-000000000000'
    and not exists (select 1 from auth.users u where u.id::text = e.payload ->> 'actor_id');
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

-- Every night: removes from the Auth audit log what it keeps about people who no longer have an Auth
-- user: their email. The rows of what they did are deleted (above). The rows of what the service did
-- to them with the secret key (the dashboard, a script: actor_id all zeros, the person in traits)
-- keep the action, the time and the person's id, and lose the rest (the email, the phone): they are
-- the record of what the key did. Kept as they are: rows that name no one, and everything about
-- people who still exist. Returns how many rows were deleted or cleared. Runs after the clean-up of
-- unfinished sign-ups. If the key may have leaked, pause the jobs before the night (the incident plan
-- says how), so the emails of the people it deleted stay until it is investigated.
create function private.delete_sign_in_records_of_deleted_users()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted integer;
  cleared integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(4210172001);
  deleted := private.delete_own_sign_in_records_of_deleted_users();

  update auth.audit_log_entries e
  set payload = jsonb_set(e.payload::jsonb, '{traits}',
                          jsonb_build_object('user_id', e.payload -> 'traits' ->> 'user_id'))::json
  where e.payload ->> 'actor_id' = '00000000-0000-0000-0000-000000000000'
    and e.payload -> 'traits' ->> 'user_id' is not null
    and (e.payload -> 'traits')::jsonb <> jsonb_build_object('user_id', e.payload -> 'traits' ->> 'user_id')
    and not exists (select 1 from auth.users u where u.id::text = e.payload -> 'traits' ->> 'user_id');
  get diagnostics cleared = row_count;

  return deleted + cleared;
end;
$$;

-- Every 5 minutes: for each person refused for being under 16 at least a minute ago, deletes the
-- Auth audit log's rows of what they did since their sign-up started, so the rows with their email are
-- gone within minutes. A person signing up in the app does everything themselves, so all those rows
-- are of that kind. Only theirs: what other deleted people did, and the record of what the secret key
-- did, wait for the night (above), so a refusal can't be used to wipe what a leaked key did before the
-- incident plan pauses the jobs. "Since their sign-up started" because the key can create a user with
-- the id of someone it deleted, then refuse it. Nothing is deleted for an id that has an Auth user
-- again. The minute lets a request the login service was still finishing for the person write its rows
-- first. Nothing to do: only a look at the queue.
create function private.delete_sign_in_records_of_refused_sign_ups()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted integer;
begin
  if not exists (select 1 from private.sign_in_record_deletions q
                 where q.requested_at < now() - interval '1 minute') then
    return 0;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(4210172001);
  with refused as (
    delete from private.sign_in_record_deletions q
    where q.requested_at < now() - interval '1 minute'
    returning q.who, q.signed_up_at
  )
  delete from auth.audit_log_entries e
  using refused r
  where e.payload ->> 'actor_id' = r.who::text
    and e.created_at >= r.signed_up_at
    and not exists (select 1 from auth.users u where u.id = r.who);
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

revoke all on function private.current_terms_version() from public, anon, authenticated, service_role;
revoke all on function private.forget_user(uuid) from public, anon, authenticated, service_role;
revoke all on function private.delete_unfinished_sign_ups() from public, anon, authenticated, service_role;
revoke all on function private.delete_own_sign_in_records_of_deleted_users()
  from public, anon, authenticated, service_role;
revoke all on function private.delete_sign_in_records_of_deleted_users()
  from public, anon, authenticated, service_role;
revoke all on function private.delete_sign_in_records_of_refused_sign_ups()
  from public, anon, authenticated, service_role;
revoke all on table private.sign_in_record_deletions from public, anon, authenticated, service_role;

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'delete-unfinished-sign-ups',
  '17 3 * * *',
  'select private.delete_unfinished_sign_ups()'
);
select cron.schedule(
  'delete-sign-in-records-of-deleted-users',
  '47 3 * * *',
  'select private.delete_sign_in_records_of_deleted_users()'
);
select cron.schedule(
  'delete-sign-in-records-of-refused-sign-ups',
  '*/5 * * * *',
  'select private.delete_sign_in_records_of_refused_sign_ups()'
);
