# 382 — Library: Dec 30 Anchor Bible volumes and essays (eight books)

**Date:** 2026-12-30
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261230201443_library_dec30_anchor_and_essays.sql` (applied via Supabase MCP `apply_migration`). Eight of the fifteen books proposed on Dec 29, 36 new people, 38 essays, and a new study set. Seven existing people were reused.

| Title | Author(s) | Series / vol. | Publisher | Year | ISBN-13 |
|---|---|---|---|---|---|
| *Daniel, Esther, and Jeremiah: The Additions* | Carey A. Moore | AB 44 | Doubleday, Garden City, NY | 1977 | `9780385047029` |
| *I Maccabees* | Jonathan A. Goldstein | AB 41 | Doubleday, Garden City, NY | 1976 | `9780385085335` |
| *II Maccabees* | Jonathan A. Goldstein | AB 41A | Doubleday, Garden City, NY | 1983 | `9780385048644` |
| *The Gospel According to Luke (X–XXIV)* | Joseph A. Fitzmyer | AB 28A | Doubleday, Garden City, NY | 1985 | `9780385155427` |
| *Entrusted with the Gospel: Paul's Theology in the Pastoral Epistles* | Andreas J. Köstenberger, Terry L. Wilder (eds) | — | B&H Academic, Nashville, TN | 2010 | `9780805448412` |
| *The German Protestant Church Struggle: Toward a New History* | Blake McKinney | — | Fortress Press, Minneapolis | 2026 | `9798341901971` |
| *James* | Daniel Doriani | REC, no volume | P&R Publishing, Phillipsburg, NJ | 2007 | `9780875527857` |
| *Christian Education: A Guide to the Foundations of Ministry* | Freddy Cardoza (ed) | — | Baker Academic, Grand Rapids, MI | 2024 (orig. 2019) | `9781540969712` |

## Decided

- Parker confirmed the four Anchor volumes are Doubleday hardcovers. *Christian Education* is the 2024 paperback (orig. 2019), genre Applied Theology. *Entrusted with the Gospel* is Biblical Theology. Both are edited volumes.
- All eight are owned print, English, `needs_review = false`. Commentaries are reference; the other books are unread.
- Coverage: Fitzmyer → Luke; Doriani → James. These join their commentary sets through coverage. The three Apocrypha commentaries have no Bible coverage, like the existing Anchor Bible Apocrypha volumes.
- Essays, as Parker asked:
  - *Entrusted with the Gospel*: 12 essays. Titles and authors from the table of contents (Everand) and the Library of Congress contents in Open Library, correcting the Open Library typo in chapter 5 to *The Sovereign Savior of 1 and 2 Timothy and Titus*. Chapter 1 is pp. 1–27, verified from the chapter excerpt. Pages for chapters 2–12 are null because they were not verified.
  - *Christian Education*: introduction plus 25 chapters, from Baker Academic's own excerpt of the 2024 paperback (`9781540969712`). All 26 starting pages come from that table of contents. Ending pages are recorded only for the introduction (3) and chapter 1 (17), which the excerpt shows; the rest are null.
- **Apocrypha studies:** Parker first chose to add the Apocrypha volumes to Septuagint studies, then changed Q10 before this migration was applied: create a new **Apocrypha studies** set and add these and other relevant books. Septuagint studies was not changed.
  - The new set (`apocrypha-studies`) copies the current structure of Septuagint studies: kind `language`, section Language tools, no rules, no defaults, owned by Parker, ordered after it (`sort_order` 3). `resource_sets` has no description column.
  - Nine books: the three new Anchor volumes; existing Anchor *I and II Esdras*, *Judith* and *The Wisdom of Ben Sira*; deSilva *Introducing the Apocrypha*; Komroff *The Apocrypha*; Metzger *The Oxford Annotated Apocrypha*.
  - Left out: Pseudepigrapha collections (Charlesworth, Gurtner), general Septuagint texts and reference works, Dead Sea Scrolls, Josephus and Philo, and dictionary articles within general reference works. Existing memberships were preserved.
- Held until Parker confirms editions: Anchor *The Wisdom of Solomon*, *The Letter of James*, *The Gospel According to John XIII–XXI* and *Tobit*; Lane *Hebrews*; Bauckham *The Theology of the Book of Revelation*; Hughes *A Commentary on the Epistle to the Hebrews*. No New Testament Theology series or Philip Edgcumbe Hughes person was created.

## Schema changes

- `20261230201443_library_dec30_anchor_and_essays.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The seven held books are waiting for Parker's edition confirmations. The held Anchor Apocrypha volumes (*The Wisdom of Solomon* and *Tobit*) would fit **Apocrypha studies** when added.

## Surprises (read these before the next session)

- None of the eight books was in PPP before this batch. No soft-deleted matches.
- Doubleday and Fortress Press are not in the publishers registry, so five books have a null `publisher_id`, like existing books from those publishers. No publisher rows were created.
- The Luke title uses the house-style en dash `(X–XXIV)`; the existing first volume is stored with a hyphen: *The Gospel According to Luke (I-IX)*.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Commentary coverage verified, except the intentional Apocrypha exception
