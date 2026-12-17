---
name: feature-safety
description: Safety and abuse review for a new Metz feature, before it is built. Use when planning any feature that lets people find, see, contact or meet each other, post anything, share location, or that users under 18 can reach. Produces the safety requirements the feature must meet.
---

# Safety review before building a feature

Metz gets people to meet in person through links anyone can forward. Organisers can be 16 or 17, and
guests have no account, so a guest can be any age. Safety is designed in before the code.
Answer each question below in writing (in the plan, or in the reply), then build what the answers require.

## 1. How could this be abused?

Think like each of these, and write down what they could do with the feature:

- an adult trying to reach a minor
- a stalker trying to find out where someone is or will be
- a harasser someone has blocked
- a scammer or spammer
- someone posting illegal content
- someone faking a count, a status, a badge or a show-up record

## 2. What the feature must have

- **Report and block** from wherever the content or person appears. Blocked users can't see or contact
  each other anywhere, enforced in the database.
- **Reports go to the moderation queue** a person works through. Reports about minors first.
- **Terms accepted** before anyone can post.
- **Safe if a guest is a child:** guests have no account and no checked age. Nothing in Metz may let
  anyone contact a guest, or learn more about a guest than the name the guest typed.
- **Minimum data:** only what the feature needs, kept only as long as needed. Where a meeting is, never a
  history of where a person is. Approximate location by default.
- **Private things are private by the database:** unguessable ids and row level security, never just
  hidden in the UI.
- **Nothing the client sends is trusted** for counts, statuses, roles or moderation: database functions
  or triggers write those.
- **No personal data** in logs, crash reports or push notification text.

## 3. What it changes elsewhere

- New data, permissions or packages: the `privacy-sync` skill.
- Database changes: the `db-change` skill.
- A new risk, or a protection weakened: update `docs/legal/risk-assessment.md`, and ask the owner.

## 4. Tests that prove it

List the tests the feature needs to prove each protection above, especially in the database (another
user, a guest without an account, a banned user, anon). Each one seen failing once.

## 5. Ask, don't guess

If the feature needs a decision only the owner can make (who can see what, the ages, the countries),
ask with a clear question and the options, and record the answer in `docs/project/decisions.md`.
