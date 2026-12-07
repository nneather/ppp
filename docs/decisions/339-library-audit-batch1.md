# 339 — Library audit batch 1 (high-confidence fixes)

**Date:** 2026-12-02
**Module:** library
**Tracker session:** ad-hoc data cleanup (audit 2026-12-02)

## Built

- Migration `20261202205830_library_audit_batch1_high_confidence.sql` (hosted push). DML only. These are the high-confidence fixes from a read-only audit of all live books and people (audit notes kept outside the repo, in the bot's notes folder).
  - **Split 6 people rows that held several people.** Each first person keeps the row id; the others were added and placed in byline order. Now: Blass, Debrunner, Funk (BDF) · Davis, Graham, Burge · Goleman, Boyatzis, McKee · Graff, Birkenstein, Durst, Panning Davies · A. Scott Moreau, Corwin, McGee · Provan, Long, Longman. Existing V. Philips Long was reused. 7 new people.
  - **9 name typos fixed.** Süskind, Friedrich Schiller, Friedrich Ranke, Greenblatt, Alexandre Dumas, Bessel van der Kolk (dropped "M.D."), plus Blass in the split. Raz Bradburz was merged into the existing Ray Bradbury, and Friederich Nietsche into Friedrich Nietzsche (`merged_into_id` + `deleted_at`, the `library_merge_people` way).
  - **9 initial fixes.** Multi-initial middles moved into the first name (Weima precedent): J. R. R. Tolkien, Christopher J. H. Wright, Henri J. M. Nouwen, H. G. M. Williamson, M. L. W. Laistner, D. C. M. Zorn. Initials spaced: R. C. Sproul, B. B. Warfield, E. W. Hengstenberg.
  - **8 organisation authors** stored as one last name (UTSA precedent): Presbyterian Church in America, New American Standard Bible, Fellowship of Christian Athletes, Reformed Presbyterian Church Evangelical Synod, three German synod or conference rows, and Schlachter 2000.
  - **9 unused people soft-deleted.** Junk "Wright, N. | T.", "Simon", "Schuster", "sha", "Matthews Walton", "Chavalas", "New International Version", Woodrow Wilson, John E Woods.
  - **38 titles fixed.**
    - 10 typos: Spurgeon's Sermons ×5, Lays of Beleriand, New Bible Dictionary trailing comma, Ezra–Nehemiah, Grammatik, Fahrenheit 451.
    - 3 inverted articles: *The Inner Voice of Love*, *A New Concordance of the Old Testament*, *Silence: A Novel*.
    - 25 English titles or subtitles moved from catalog sentence case to title case.
  - **14 ISBN-10s converted to ISBN-13.**
  - **36 books linked to the publisher registry.** 32 matched the registry name exactly; 4 matched an alias. 22 blank locations were filled from the registry default.

## Decided

- Owner approved the high-confidence batch only. Medium and low items (en dashes, multi-volume "…, The" sets, IVP ebook ISBNs, impossible years, series volume numbers, duplicate books, import cleanup) were not touched.
- Every UPDATE is guarded on the old value, so a re-run is a no-op. No hard deletes of people or books.
- German subtitles stay in German capitalisation. Skipped as ambiguous: *Living the Christian Year* (messy catalog subtitle) and Schopenhauer *Essays and Aphorisms* (subtitle is a translator statement).

## Schema changes

- `20261202205830_library_audit_batch1_high_confidence.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- Merging Bradbury and Nietzsche exposed duplicate books: two *Fahrenheit 451* rows, and *The Genealogy of Morals* beside a misspelled *The Geneology of Morals*.
- Three newly linked books now have a registry default location they could take. Not filled; they weren't in the approved list.

## Surprises (read these before the next session)

- 3 people flagged as unused (D. R. Denton, Wungtei Buchem, Nili Fox) author journal articles, so the guard kept them. The audit only counted book and essay links.
- The audit said 10 organisation rows; the real count was 8.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: split books show full bylines; 0 ISBN-10s left; 0 registry-matching publisher texts left unlinked; no duplicate people names
