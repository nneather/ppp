# 338 — Resilient Ministry paperback

**Date:** 2026-12-02
**Module:** library
**Tracker session:** ad-hoc data fix (follow-up to 337)

## Built

- Migration `20261202204219_library_resilient_ministry_paperback.sql` (hosted push). DML only.
  - *Resilient Ministry* — year 2012 → **2013**, ISBN `9780830864614` (ebook) → **`9780830841035`** (IVP paperback).

## Decided

- Owner: the shelf copy is the paperback. Publisher `IVP`, Downers Grove, IL already matched *The Politics of Ministry*, so they were left as is.
- Open Library lists the paperback as InterVarsity Press, 2013, with the byline "Bob Burns, Tasha D. Chapman, Donald C. Guthrie". The checksum is valid.

## Schema changes

- `20261202204219_library_resilient_ministry_paperback.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- *The Politics of Ministry* also stores an ebook ISBN (`9780830873807`; paperback `9780830841509`). Raised in the 2026-12-02 library audit, not changed.

## Surprises (read these before the next session)

- None

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: year 2013, ISBN 9780830841035
