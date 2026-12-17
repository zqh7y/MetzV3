---
name: feature-safety
description: Safety and abuse review for a new Metz feature, before it is built. Use when planning any feature that lets people find, see, contact or meet each other, post anything, share location, or that users under 18 can reach. Produces the safety requirements the feature must meet.
---

# Safety review before building a feature

Metz gets strangers to meet in person, and users can be 13 to 17. Safety is designed in before the code.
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
- **Teens and adults stay apart** (while the minimum age is 13): the feature must not let an adult see,
  find or contact a user under 18, or the other way round. Enforced in the database, not the UI.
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
user, a blocked user, a teen and an adult, anon). Each one seen failing once.

## 5. Ask, don't guess

If the feature needs a decision only the owner can make (who can see what, the ages, the countries),
ask with a clear question and the options, and record the answer in `docs/project/decisions.md`.
