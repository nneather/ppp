# 393 — Studies: add DLNT "Pride and Humility" to Gold and Pearls

**Date:** 2026-12-31
**Module:** studies
**Tracker session:** ad-hoc paper sources

## Built

- Migration `20261231130620_library_dec31_dlnt_pride_and_humility.sql` (applied via Supabase MCP `apply_migration`; DML only).
- DLNT "Pride and Humility" (Polhill, p. 961) added as a candidate (`study_sources`, `usage = 'candidate'`) on the Gold and Pearls paper (`d402664b-ca63-48fe-8a90-9d2978c643c2`), in "Potential articles: dress, gold & jewels", beside DLNT "Virtues and Vices".

## Decided

- Parker asked on 2026-12-31: "Add pride and humility, but that's it." None of the other possible fits listed in decision 392 was added.
- The insert is guarded, so a rerun changes nothing and does not restore the candidate if Parker removes it later.

## Schema changes

- `20261231130620_library_dec31_dlnt_pride_and_humility.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- None

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
