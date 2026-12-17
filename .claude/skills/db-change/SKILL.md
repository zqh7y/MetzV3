---
name: db-change
description: How to change the Metz database safely - a new table, column, policy, function, trigger or storage bucket. Use for any change under supabase/, before writing the migration. Gives a migration template and a pgTAP test template that follow the project's deny-by-default rules, and the commands that prove them.
---

# Changing the database

Every rule in CLAUDE.md's "Database" section applies. This is how to follow them.

## 1. Before writing SQL

- Does the change store **personal data**, or change who can see it? Then run the `privacy-sync` skill in
  the same change.
- Does it let people **find, contact or meet** each other? Then run the `feature-safety` skill first.
- Decide, for each role (`anon`, `authenticated`, `service_role`) and each operation (select, insert,
  update, delete, execute): who may do it, to which rows, and which columns. Anything not listed is denied.
- List every value the client must not fake (counts, statuses, ownership, trust, moderation, roles). Only
  a function or trigger writes those.

## 2. Write the migration

```bash
npx supabase migration new <short_name>
```

Start from [migration-template.sql](migration-template.sql). It shows:

- `check` constraints for lengths, ranges and enums, `not null`, and foreign keys with a deliberate `on delete`
- `owner_id default auth.uid()` so the database sets ownership
- row level security on, and one policy per role and operation, with `(select auth.uid())`
- **column grants**: `grant insert (title), update (title)`, so protected columns can't be written
- a `security definer` function with `set search_path = ''`, fully qualified names, its own
  `auth.uid()` check, `revoke ... from public, anon`, and an explicit `grant execute`

Never `using (true)` for writes. Never rely on Supabase's default grants. Never edit the hosted database
by hand: every change is a migration.

## 3. Write the tests

Copy [test-template.sql](test-template.sql) to `supabase/tests/database/<NN>_<name>.test.sql`. Test what
each role **cannot** do, not only what it can: another user's rows, protected columns, anon, the function
called on someone else's row. `00_secure_defaults.test.sql` already checks the whole schema for row level
security, `security_invoker` views and `search_path`.

**See every new test fail once:** break the rule it protects (widen a grant, open a policy, drop the owner
check in the function), run it, and put it back.

## 4. Prove it

With Docker (CI does the same):

```bash
npx supabase db start   # in a cloud session, first: nohup dockerd >/tmp/dockerd.log 2>&1 &
npx supabase test db
npx supabase db lint --schema public --fail-on error
npx supabase issues --type security --fail-on warning
```

Without Docker, against a local Postgres with pgTAP (a good sign, not a guarantee):

```bash
scripts/test-db-local.sh   # as a Postgres superuser, e.g. su postgres -c "scripts/test-db-local.sh"
```

Once a hosted project exists: `npx supabase issues --type security --remote`, and no new warnings.

## 5. Before calling it done

Run the `done-check` skill, and have the `security-reviewer` agent review the diff: database changes
always get an independent review.
