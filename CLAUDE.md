@AGENTS.md

# Metz V3: project rules

Metz is an app for meeting people near you, in real life. It will ship on Google Play.
Strangers meeting in person makes safety, privacy and security part of every feature, not a later pass.
These rules apply to every change.

## Definition of done

A change is not done until all of these pass, and the result is reported honestly (failures included):

1. `npx tsc --noEmit`, `npx expo lint`, `npx expo-doctor`
2. Unit tests, and database tests for every table, policy and function touched (`npx supabase test db`)
3. `npx supabase db lint` once the database exists, and the Supabase security advisor has no new warnings
4. A second review of the diff before it is called done: re-read it against the security rules below, and for
   anything touching auth, RLS, database functions, storage or personal data, get an independent review
   (a separate reviewer that sees the code, not the conclusion)
5. The web preview still loads, when the change affects what the user sees

Never claim "no bugs" or "fully secure". Say what was checked and what was not.

## Security rules

**Database (Supabase / Postgres): deny by default**
- Every table has row level security enabled and explicit policies for each role and operation it needs.
  No policy means no access. Never use `using (true)` for writes.
- Grants are explicit. Do not rely on Supabase's default grants to `anon` and `authenticated`.
- The client is never trusted. Anything that must not be faked (attendee counts, meeting status, show-up
  record, trust tier, moderation state, roles) is written only by database functions or triggers, never
  by a client `update`. Columns like these are not updatable by `authenticated`.
- `security definer` functions always `set search_path = ''`, use fully qualified names, check
  `auth.uid()` themselves, and are `revoke`d from `public`/`anon` unless they must be public.
- Validate in the database too: `not null`, `check` constraints for lengths, ranges and enums, foreign keys
  with deliberate `on delete` behaviour. Client validation is for the user's convenience only.
- Every schema change is a migration in `supabase/migrations/`. Never change the hosted database by hand.

**Keys and secrets**
- The app only ever holds the Supabase URL and the publishable key (`EXPO_PUBLIC_*`). Never a secret key,
  `service_role` key, database password or third-party secret: those live in Edge Function secrets.
- Never commit `.env.local` or any secret. CI scans for secrets.

**Auth and sessions**
- Email confirmation on. Strong minimum password rules. Rate limits on.
- The session is stored encrypted on the device (Keychain/Keystore), not in plain storage.
- Re-authenticate before sensitive actions (change email or password, delete account).

**Location and personal data**
- Collect the minimum. Store where a meeting is, never a history of where a person is.
- Prefer approximate location for finding nearby meetings; ask for precise location only if a feature truly needs it,
  in the foreground, after an in-app explanation.
- Private meetings: unguessable ids and RLS, never just hidden in the UI.
- No personal data in logs, crash reports, analytics or push notification text.
- No ads or analytics SDK without updating the privacy policy and the Play Data safety answers first.

**User-generated content and safety**
- Users accept the terms before they can post anything.
- Every user and every piece of content can be reported and blocked from inside the app.
- Reports go to a moderation queue that a person acts on. Blocked users can't see or contact each other.
- Child sexual abuse and exploitation is prohibited in the terms and community guidelines, and the
  in-app report flow covers it.
- Enforce the minimum age at sign-up.

**Dependencies**
- Add packages with `npx expo install`. Keep the lockfile committed. Prefer Expo and Supabase packages
  over unknown third-party ones. `npm audit` runs in CI.

## Legal and Google Play

`docs/google-play-launch.md` lists what Google Play and the law require, and what is done.
Update it whenever a feature changes what data the app collects, who can see it, or what permissions it asks for:
the privacy policy, the terms and the Data safety answers must always match what the app really does.
Legal pages are drafts until a lawyer has reviewed them; say so, never present them as legal advice.
