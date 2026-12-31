# 415 — Library: Dec 31 Bauckham Revelation and Hughes Hebrews

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261231212300_library_dec31_bauckham_hughes.sql` (applied via Supabase MCP `apply_migration`). Two of the six books held after [383](383-library-dec30-anchor-tobit.md), and a new series.

| Title | Author(s) | Series / vol. | Publisher | Year | ISBN-13 |
|---|---|---|---|---|---|
| *The Theology of the Book of Revelation* | Richard Bauckham | NTT, no volume | Cambridge University Press, Cambridge | 1993 | `9780521356916` |
| *A Commentary on the Epistle to the Hebrews* | Philip Edgcumbe Hughes | — | Eerdmans, Grand Rapids, MI | 2019 (orig. 1977) | `9780802877314` |

## Decided

- Neal confirmed both paperbacks: Bauckham's 1993 paperback and Hughes's 2019 paperback reissue.
- New series **New Testament Theology** (`NTT`), `include_in_citation = false`.
- Both are owned print, English, monographs, `needs_review = false`. Bauckham is Biblical Theology, unread, with no study set. Hughes is Commentary, reference, with Bible coverage Hebrews, so it joins **Commentaries: Hebrews** through coverage. No manual set members.
- Both existing author records were reused. No new people.
- Still held: Anchor *The Wisdom of Solomon*, *The Letter of James* and *The Gospel According to John XIII–XXI*, and Lane *Hebrews*.

## Schema changes

- `20261231212300_library_dec31_bauckham_hughes.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The four remaining books are waiting for Neal's edition confirmations.

## Surprises (read these before the next session)

- No duplicate books existed.
- Philip Edgcumbe Hughes already existed as a separate person, added on Dec 31 for two *Evangelical Dictionary of Theology* articles. It was reused instead of creating another record. It remains separate from Philip Hughes (*A Popular History of the Reformation*).
- The `author_display` trigger abbreviates the middle name, so the book shows **Philip E. Hughes**. The person record keeps the full middle name Edgcumbe.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Commentary coverage verified
