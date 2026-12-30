# 383 — Library: Dec 30 Anchor Bible Tobit

**Date:** 2026-12-30
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261230235420_library_dec30_anchor_tobit.sql` (applied via Supabase MCP `apply_migration`). One of the seven books held after [382](382-library-dec30-anchor-and-essays.md).

| Title | Author(s) | Series / vol. | Publisher | Year | ISBN-13 |
|---|---|---|---|---|---|
| *Tobit: A New Translation with Introduction and Commentary* | Carey A. Moore | AB 40A | Doubleday, New York | 1996 | `9780385189132` |

## Decided

- Parker confirmed on 2026-12-30: "Tobit is Doubleday hardback".
- Owned print, English, Commentary, `reference`, monograph, `needs_review = false`. The existing Carey A. Moore person record was reused.
- Metadata verified against Open Library (Library of Congress catalog data); ISBN checksum passed.
- No Bible coverage, like the other Anchor Bible Apocrypha volumes.
- Added to **Apocrypha studies** as an `include` member (`bibliographical = true`), bringing it to ten books. The app sorts set members by title.
- Still held: Anchor *The Wisdom of Solomon*, *The Letter of James* and *The Gospel According to John XIII–XXI*; Lane *Hebrews*; Bauckham *The Theology of the Book of Revelation*; Hughes *A Commentary on the Epistle to the Hebrews*.

## Schema changes

- `20261230235420_library_dec30_anchor_tobit.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The six remaining books are waiting for Parker's edition confirmations.

## Surprises (read these before the next session)

- No duplicate or soft-deleted match existed.
- Location is `New York`, matching the catalog record and the Anchor Bible volumes *The Wisdom of Ben Sira* and *The First and Second Letters to Timothy*. Earlier Doubleday volumes were published in Garden City.
- Doubleday has no publishers registry entry, so `publisher_id` is null, as on the sibling rows.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Commentary coverage verified, except the intentional Apocrypha exception
