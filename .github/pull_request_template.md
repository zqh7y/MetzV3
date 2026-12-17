## What and why

<!-- What this changes, and why. Link the issue if there is one. -->

## How it was checked

<!-- What you ran and saw, failures included. Not "it works": what was checked, and what was not. -->

## Checklist (CLAUDE.md, "Definition of done")

- [ ] `npm run check` passes (types, lint and formatting, unit tests)
- [ ] `npx expo-doctor` passes
- [ ] Database changes: a migration in `supabase/migrations/`, with RLS, explicit grants and pgTAP tests
- [ ] `npx supabase test db`, `npx supabase db lint --schema public --fail-on error` and
      `npx supabase issues --type security --fail-on warning` pass (database changes only)
- [ ] Every new test was seen failing once
- [ ] Security rules in `CLAUDE.md` re-read against this diff; auth, RLS, functions, storage or personal
      data changes had an independent review
- [ ] No personal data in logs, crash reports, analytics or notification text
- [ ] `docs/google-play-launch.md`, the privacy policy and the Data safety answers still match what the app
      does (data collected, who sees it, permissions)
- [ ] The web preview still loads (changes to what the user sees)
