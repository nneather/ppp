# 340 — Library audit batch 2

**Date:** 2026-12-02
**Module:** library
**Tracker session:** ad-hoc data cleanup (audit 2026-12-02, follow-up to 339)

## Built

- Migration `20261202211337_library_audit_batch2.sql` (hosted push). DML only.
  - **En dashes:** 42 number ranges in titles and subtitles now use an en dash, e.g. *Psalms 1–50*, *Hebrews 9–13*, *1 Kor 11,17–14,40*.
  - **Multi-volume sets:** *The Life of John Marshall* vols 1–4 (volume numbers added), *The Annotated Shakespeare* 1–3, and *The Works of John Bunyan* 1–3 now have the article first and the volume in the volume field.
  - **Print ISBNs:** six IVP ebook ISBNs were replaced with print ISBNs: *Politics of Ministry* 9780830841509, Schreiner *1 Corinthians* 9780830842971, Sklar *Leviticus* 9780830842841, Edgar *Created & Creating* 9780830851522 (year 2017), Anderson *Qur'an in Context* 9780830851423, and Labberton *Called* 9780830836833.
  - **Impossible years:** 12 import years. The first publication year went into `original_year`, the year was cleared, and each book was marked `needs_review` for the shelf pass. They are *Robinson Crusoe* (1719), *Ben Hur* (1880), *A Tale of Two Cities* (1859), *Oliver Twist* (1838), *The Great Gatsby* (1925), *Death of a Salesman* (1949), *Macbeth* (1623), *Orthodoxy* Lumen (1908), *War and Peace* (1869), *Uncle Tom's Cabin* (1852), Eusebius *Ecclesiastical History*, and Ranke *Tristan und Isold* (the last two have no original year).
  - **Volume numbers:** Tabb *All Things New* NSBT 48 · Arnold *Colossians* WBC 44A (2nd ed.) · Wright *Colossians and Philemon* TNTC 12.
  - ***Getting the Message:*** the two rows are now distinct editions. The 1996 P&R row is the First edition. The blank, not-owned row is now the owned Revised edition: P&R Publishing, Phillipsburg, NJ, 2022 (`original_year` 1996), 9781629950143. Both have the subtitle *A Plan for Interpreting and Applying the Bible*.
  - ***The Genealogy of Morals:*** kept; it took the 1989 Vintage printing year from the misspelled twin, with 1887 as original year. Its one metadata proposal was moved over, and *The Geneology of Morals* was soft-deleted.
  - ***To Seek and to Save*** (Ferguson): genre Devotional.

## Decided

- Owner yes on items 1–5 and 7, with item 6 answered as above.
- *Fahrenheit 451* was not merged. One row says Simon & Schuster 1953 with no ISBN; the other has an Adelphi/Spanish-group ISBN and no year. They can't be shown to be the same edition, so both stay pending owner's answer.
- *God Behaving Badly* was skipped. The ISBN is the IVP ebook, but the publisher text names the ReadHowYouWant large-print edition. Owner to choose.
- MacLaren *Expositions of Holy Scripture: Genesis* (EHS) was skipped. The IndyPublish volume covers Genesis–Numbers and has no clear volume number.
- Impossible years were cleared rather than guessed. The real printing year comes from the copy in hand.

## Schema changes

- `20261202211337_library_audit_batch2.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- *Fahrenheit 451* copies, *God Behaving Badly* edition, EHS volume.

## Surprises (read these before the next session)

- Sklar *Leviticus* print is the 2014 IVP US paperback; the record still says 2013.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: 0 hyphen ranges, 0 inverted titles, 1 IVP ebook ISBN left (God Behaving Badly), Getting the Message ×2 distinct, misspelled Morals soft-deleted
