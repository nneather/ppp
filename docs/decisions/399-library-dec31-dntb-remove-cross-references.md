# 399 — Library: remove cross-reference placeholders from the *Dictionary of New Testament Background*

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library cleanup

## Built

- Migration `20261231132954_library_dec31_dntb_remove_cross_references.sql` (applied via Supabase MCP `apply_migration`; DML only).
- Soft-deleted all 34 leftover see-reference rows left by decision 394 on the *Dictionary of New Testament Background* book (`abf8e1af-36ec-4076-a8a0-423fec13f1db`). None was skipped.

## Decided

- On 2026-12-31 Parker said: "You can keep those articles for now. Delete the placeholder rows". All 12 Gold and Pearls candidates remain unchanged.
- The migration identifies each row by its explicit id, title, and parent book, and only acts on live rows that are still title-only placeholders.
- Before deletion, all 66 public tables and storage objects were checked for references to these ids. This covered every foreign key to `essays` (`essay_authors`, `book_bible_coverage`, `book_ancient_coverage`, `scripture_references`, `book_topics`, `study_sources`, `resource_set_members`), as well as study notes and citations. No dependent rows were found. The only references were the 34 original creation entries in `audit_log`, which are preserved.
- The migration rechecks dependencies and skips any row that has acquired one. No dependent rows are deleted.
- Uses the normal soft-delete pattern of `softDeleteEssayAction`: sets `essays.deleted_at` to the current time. The rows can be restored by clearing `deleted_at`, or through the audit log.
- Rerunning the migration changes nothing and preserves the original deletion time.

## Verification

- 34 target rows soft-deleted; 313 live DNTB articles remain, with 319 author links and 12 live Gold and Pearls candidates.

## Schema changes

- `20261231132954_library_dec31_dntb_remove_cross_references.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Rows removed

- Abba Hilqiah — `a5560e2e-2772-4812-b323-4849829a6648`
- Abraham — `75a9850e-0954-4aef-ad74-e8cd9913aa04`
- Administration, Roman — `b00170a8-3807-44ce-8b0f-05c5ebb79ac2`
- Afterlife — `7032a9ef-6470-43d4-86d0-a721a9c6ba94`
- Alchemy — `3b01d06a-1c7a-4c35-b127-b5b9d2f5a7c8`
- Amram, Visions of — `a63cabda-fd25-4429-9713-f8e51e00d509`
- Amulets — `2c42e874-cb85-4352-bbcb-b7be87a0df9f`
- Ancestors — `d211507c-e5c1-43f2-af8a-63fe007e1b8d`
- Angelic Liturgy — `95174558-0852-41fd-868d-4be871c02a81`
- Antiochids — `b90de9a0-48ef-4a9a-950d-3ae6030589cf`
- Antipas — `7225bf3a-6ae2-4fa3-825e-a6b0c20b2f7b`
- Apocryphon of Jeremiah — `cf71375d-203c-4e6b-b816-5c14c5d2498f`
- Apotheosis — `b1c88bb2-7349-4828-be0b-088c57061698`
- Aquila — `a331ebd5-6b09-4bf1-8ad5-3a7513e4a99b`
- Archelaus — `e5297c61-4268-4371-b1ba-b35b26b583f6`
- Army, Roman — `abeb0831-7acf-46fe-9318-46fe19ef4b21`
- Artapanus — `75457f29-a4bc-485a-bdce-d16cc6cc2fb2`
- Assumption of Moses — `876ce119-7548-4e2d-9783-0c22df14bfc3`
- Astrology — `c1113e84-bc06-4e77-83e9-7072f07bfb88`
- Astrology, Jewish — `1e06e835-0925-4ebb-ba77-f3ce41a98c04`
- Auxiliaries — `fd4f1781-25ad-4a3b-9c4a-8ccab71b2530`
- Babatha Archive — `b3052df2-2702-4511-8624-2fda2c6efa77`
- Bar Kokhba Letters — `1d7c7f8a-db6d-4c24-9eeb-cb11a6ec0166`
- Betrothal — `4a4eaeeb-538d-4c8c-b0ea-d44aa8de841a`
- Boethusians — `9a92aaa4-107d-48ae-8c5d-ef61654b3050`
- Book Culture — `e57c192a-8e43-45f3-bbac-7a6d9daecea4`
- Book of Mysteries (4Q299-301 and 1Q27) — `0cf3feb5-5074-45a0-8356-c93e1902f84c`
- Brontologion — `6ef470d2-f875-48ad-aa76-6179a61c8a5e`
- Caesar's Household — `a5462a05-924c-4893-a7a3-d7e7b8f6299e`
- Calendars, Roman — `ad622fc1-b3b0-4baa-b060-91683e75a3d0`
- Celibacy — `852ce7b0-f81e-4170-bc2a-980af3bb5355`
- Census — `ee6d5c3d-51ef-4041-964d-d0dab843939e`
- Centurion — `1eaa866a-1867-41e1-b094-f11986f2ac97`
- Childbearing — `9c408567-2d59-4c3b-b1be-933d971f7b87`

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
