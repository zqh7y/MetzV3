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
2. **Keep the evidence.** Don't delete logs. Write down what you saw and when.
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

## Incident record

Every incident, even a small one, is recorded (Data Security Regulations, reg. 11; GDPR Art. 33(5)).
Keep personal data out of this file: refer to people by an internal id.

| Found | What happened | Data and people affected | Who was told, when | Fixed |
|---|---|---|---|---|
| none yet | | | | |
