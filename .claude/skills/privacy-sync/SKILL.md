---
name: privacy-sync
description: Keeps Metz's privacy policy, Data safety answers and other legal documents true when the app changes. Use whenever a change collects new data, changes who can see data or how long it is kept, adds or removes a package, an Android permission or an SDK, or sends data to a new company.
---

# Keep the legal documents true

The privacy policy, the terms and the Google Play Data safety answers must always match what the app
really does. A mismatch is the most common way apps get into legal trouble.
[`docs/legal/data-inventory.json`](../../../docs/legal/data-inventory.json) is the source of truth.

## In the same change as the code

1. **Update the inventory first.**
   - New kind of data: a new entry in `categories` (id, name, status, leavesDevice, required, visibleTo,
     purposes, legalBasis, retention, recipients, playDataSafety). Collect the minimum: say why each item
     is needed, or don't collect it.
   - New package in `package.json` dependencies: add it to `packages`, with `"none"` or the id of the
     processor it sends data to. Read the package's docs to find out what it sends.
   - New Android permission, or one a package adds: run
     `node scripts/release-check.mjs --permissions-only`, which compares what Expo generates with the
     inventory (`__tests__/docs/permissions-test.ts` runs it on every push); update `android` and
     `app.json` (`blockedPermissions` for anything not needed). Location: approximate only, block
     `ACCESS_FINE_LOCATION`.
   - New company receiving data: a new entry in `processors`, and in `docs/legal/processors.md`.
   - Set `status` to `"live"` only when the feature is built and tested.
2. **Update the documents:** `privacy-policy.md` (the table, and any section affected), `data-safety.md`,
   and if relevant `terms-of-service.md`, `child-safety-standards.md`, `account-deletion.md`,
   `risk-assessment.md`, `database-definitions.md`. Change the "Last updated" date of each page changed.
3. **Update** `docs/google-play-launch.md` and `docs/project/tech-stack.md` if they're affected.
4. **Run** `npx jest __tests__/docs` until it passes, and `node scripts/release-check.mjs` to see the
   effect on the release list.

## Rules

- No analytics, ads, crash reporting or tracking SDK unless the owner decided it and the policy and
  Data safety answers cover it first.
- No personal data in logs, crash reports, analytics or push notification text.
- Anything that can reveal religion, health, sexual orientation or similar is sensitive: never public.
- Users under 18 get the protections in `child-safety-standards.md`. A feature that weakens them needs
  the owner's decision, written in `docs/project/decisions.md`.
- A new legal question goes into the inventory's `toConfirm`, for the lawyer.
- Never present the documents as legal advice or as final: they are drafts until a lawyer reviews them.

## Tell the owner

In the reply: what data changed, why it's needed, who can see it, and which documents changed. Plain words.
