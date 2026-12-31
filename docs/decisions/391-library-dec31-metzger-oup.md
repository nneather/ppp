# 391 — Library: set Metzger *The Text of the New Testament* to Oxford University Press

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library correction

## Built

- Migration `20261231125629_library_dec31_metzger_oup.sql` (applied via Supabase MCP `apply_migration`; DML only).
- Metzger, *The Text of the New Testament* (2nd ed., 1968), `books.id = 'e6b58063-60a8-48d4-934e-cb9f99b6bf33'`: `publisher` changed from "Clarendon Press" to "Oxford University Press"; `publisher_id` linked to the existing Oxford University Press registry row `2d99214c-4b11-4ec1-ac8f-b2fd1e4b73f2`. The display trigger set `publisher_canonical_display` to "Oxford University Press".

## Decided

- Follows [389](389-library-dec31-dated-reference-guidance.md). Parker said on 2026-12-31: "Since second edition Metzger was 1968, I don't think it has an isbn" and "Metzger is Oxford University Press".
- Place remains Oxford. It is the registry default for Oxford University Press and is used by 18 of the other 19 books linked to that publisher, including Metzger's *The Oxford Annotated Apocrypha*. The US 2nd-edition title page reads "New York and Oxford"; PPP records a single city.
- ISBN remains NULL, closing the open question in 389.
- All other fields are unchanged.
- The UPDATE is guarded by row id, title, ownership, the previous publisher, and a NULL ISBN, so a rerun changes nothing.

## Schema changes

- `20261231125629_library_dec31_metzger_oup.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- None. Verified after applying; only the publisher fields and the automatic `updated_at` changed.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
