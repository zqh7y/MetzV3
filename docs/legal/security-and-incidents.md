# Security and incident plan

> **Draft.** Internal, not published. What to do when something goes wrong with users' data or safety.
> Written for one person running Metz; update it when anyone else gets access.

**Last updated:** 2026-12-17

## What counts as an incident

- Personal data seen, changed, copied or deleted by someone who shouldn't (a breach), or a real chance of it
- A secret key, password or token exposed (in code, a log, a screenshot, a chat)
- A Supabase, GitHub, Expo or Google account signed in to by someone else
- A security hole reported by anyone (see [`SECURITY.md`](../../SECURITY.md))
- Child sexual abuse material or a child at risk: follow the [child safety standards](child-safety-standards.md) first

## The first hour

1. **Stop it.** Rotate the exposed key or password, sign out other sessions, turn off the broken feature,
   or pause the project in Supabase if needed.
2. **Keep the evidence.** Don't delete logs. Write down what you saw and when. If a Supabase secret key,
   the old `service_role` key or JWT secret, the database password or the Supabase account may be in
   someone else's hands:
   - Export Supabase's own Auth and API logs first (Logs in the dashboard): they have the same
     events with network addresses, the free plan keeps them for a day, and for some of what the key
     did they are the only record (below). Download the latest backup too if the plan has them
     (Database, Backups), before it rolls over.
   - Pause every clean-up job at once, so nothing the intruder touched is deleted until you know whom
     to tell. In the Supabase dashboard's SQL editor:
     `select cron.alter_job(jobid, active := false) from cron.job where jobname like 'delete-%';`
     (`active := true` turns them back on). While they are paused, the promises they keep are on hold:
     an under-16's refused sign-up keeps its sign-in records, deleted people's records keep their
     email, and unfinished sign-ups stay. Turn them back on as soon as the evidence is exported.
   - What is left in our database: the record of what the key did directly (creating, changing or
     deleting a login from the dashboard or a script) is kept under the service, with the email of
     the person it touched until the nightly job (03:47 UTC), then only their random number; paused
     before the night, it keeps everything. But a sign-in or password-reset link made with the key, and
     a sign-in factor it deleted, are recorded under the person, as if they had done it: those rows go
     with the person's own records the night after the person is deleted, and only Supabase's Auth
     logs (requests to `/admin/`) show the key made them. The job every 5 minutes deletes only what a
     refused under-16 did since their sign-up started; but a login with no account yet (an unfinished
     sign-up) can be signed in to with such a link and then refused, and its rows, the link's
     included, then go within minutes.
   - Pausing doesn't help if the database password leaked: whoever has it can delete rows and change
     the jobs themselves. Then Supabase's logs and the backups are the record.
   - Ask the lawyer how long to keep all of it.
3. **Start the record** below, with the time you found out.

## The first 72 hours

1. **Work out what happened:** what data, whose, how many people, since when, is it still happening.
2. **Decide who to tell:**
   - **Users at risk**, without undue delay, in plain language: what happened, what it means for them,
     what we did, what they should do.
   - **Israel's Privacy Protection Authority:** required immediately for a severe incident once the
     database is at medium or high security level. At the individual or basic level there is no legal
     duty, but tell it for any serious breach, and get advice.
   - **The data protection authority of each EU country where affected people live** (Metz has no
     establishment in the EU, so no single lead authority; our EU representative can help), **and the
     UK's Information Commissioner's Office**: within 72 hours of finding out, unless the breach is
     unlikely to put anyone at risk.
   - **Data protection authorities in other countries** where the affected people live, as their laws
     require (ask the lawyer).
   - **The police**, for a crime. **Google Play**, if the app itself was affected.
   - **A lawyer**, for anything beyond a minor incident.
3. **Supabase** tells us of a breach on its side within 48 hours where feasible; the same steps apply,
   and the same for any other company in [`processors.md`](processors.md).

## After

- Fix the cause, and add a test that would have caught it.
- Write what was learned in the record, and update this plan, the [risk assessment](risk-assessment.md)
  and the [database definitions](database-definitions.md) if they were wrong.

## Prevention, already in place

- Deny by default in the database, row level security, and tests for both
- Only the publishable key in the app; the build refuses a secret key
- Secret scanning of the whole git history on every push, and hooks that block it locally
- The session encrypted on the phone

## To do before launch

- Two-factor sign-in on GitHub, Supabase, Expo, Google Play and the email account
- Turn on GitHub's private vulnerability reporting and Dependabot alerts
- A password manager for every account, and a recovery plan if the phone or laptop is lost
- An alert when a clean-up job fails: today a failed run is only a row in `cron.job_run_details`,
  which nobody sees, so the records it should delete stay without anyone knowing

## Incident record

Every incident, even a small one, is recorded (Data Security Regulations, reg. 11; GDPR Art. 33(5)).
Keep personal data out of this file: refer to people by an internal id.

| Found | What happened | Data and people affected | Who was told, when | Fixed |
|---|---|---|---|---|
| none yet | | | | |
