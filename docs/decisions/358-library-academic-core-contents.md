# 358 — Library: academic core contents + metadata fixes

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner request: find other academic-core books that can get contents or a metadata check)

## Built

- **Data** (four migrations applied by the PPP bot; no schema change, no deletes):
  - `20261211025416_library_calvin_institutes_chapters.sql`
  - `20261211025524_library_academic_core_contents.sql`
  - `20261211025709_library_academic_core_metadata_fixes.sql`
  - `20261211025753_library_academic_core_louw_nida_unflag.sql`
- **Contents added (essays rows, idempotent inserts)** — 14 books/volumes, 363 entries:

| Book | Entries | Pages | Authors | Source |
|---|---|---|---|---|
| Calvin, *Institutes* (Hendrickson 2008, Beveridge) | 80 chapters | no | Calvin | CCEL, Beveridge headings |
| Josephus, *Complete Works* (Kregel 1999, Whiston) | 33 | no | Josephus; Whiston as translator | CCEL contents |
| Philo, *Works* (Hendrickson 1993, Yonge) | 41 treatises | no | Philo; Yonge as translator | CCEL contents |
| *Christology of the Later Fathers* (LCC 3) | 17 | no | Athanasius, the two Gregorys, Leo, + translators | archive.org catalog contents note |
| *Spiritual and Anabaptist Writers* (LCC 25) | 18 | yes | each writer | Syndetics TOC on ISBN record |
| *OT Pseudepigrapha* vol. 1 (Doubleday 1983) | 27 | yes | translators/introducers | publisher sample (first chapters PDF) |
| *OT Pseudepigrapha* vol. 2 (Doubleday 1985) | 38 | yes | none (see open questions) | Edgecomb, "OT Pseudepigrapha Works by Date" |
| Bavinck, *Reformed Dogmatics* vols. 1–4 | 17 / 14 / 9 / 18 chapters | vols. 2–3 only | Bavinck | publisher TOCs (Syndetics; Reformation Heritage) |
| *Synopsis of a Purer Theology* vol. 1 (Brill 2014) | 24 (preface + 23 disputations) | 21 of 24 | none | Brill TOC |
| Gundry (ed.), *Show Them No Mercy* | 16 (4 views + 12 responses) | yes, ranges | Cowles, Merrill, Gard, Longman | Syndetics TOC |
| *Readings from the First-Century World* | 11 chapters | yes | none | Syndetics TOC |

- **Metadata fixes** (all evidence-based, in the migration comments):
  - Josephus and Philo: the translator had been entered as the author; now Josephus/Philo are authors and Whiston/Yonge translators. Josephus gets city Grand Rapids, MI.
  - *Readings from the First-Century World*: was blank; now Baker Academic, Grand Rapids, 1998, ISBN 9780801021572, edited volume with Elwell and Yarbrough as editors.
  - *Spiritual and Anabaptist Writers*: edited volume with editors Williams and Mergal; year 2006 (WJK reissue), original year 1957.
  - *Discovering the Septuagint*: Jobes is the author (not editor); work type monograph.
  - Louw-Nida: the two identical-looking rows are Vol. 1 (Introduction and Domains) and Vol. 2 (Indices); volume numbers recorded. (A review flag set by mistake was cleared in the same session.)
- **Flagged for review** (`needs_review`, with a note stating the evidence):
  - *The Complete Works* (Advaita Ashrama, 1926): ISBN is the Vivekananda *Complete Works*, not Pseudo-Dionysius.
  - *The New Bible Dictionary* ×2: ISBN 9780842346672 is the 1982 2nd ed., but the Eerdmans row says 1962 1st ed.; the other row's "Gale Ecco 2018" imprint cannot be right.
  - *Analytical Hebrew and Chaldee Lexicon*: year 1848 is the Bagster original, not the Hendrickson reprint.
  - *The Apostolic Fathers* (Holmes): no publisher/year/edition on file.

## Decisions

- **Legitimate sources only.** Publisher samples, catalog records (Syndetics/LoC style TOCs), CCEL public-domain translations, and scholar-maintained indexes. Full-text scans of in-copyright books on archive.org/docslib/Z-Library were not used to read page numbers, so LCC 3, Calvin, Josephus, and Philo are titles-only.
- **Chapter-level for monographs** (Bavinck, Calvin): sub-headings are not loaded.
- **Titles are set in title case** where the source prints capitals (Calvin/Beveridge); LCC 3 document titles are prefixed with the document-set heading so they group in search.
- OTP vol. 1 authors come from the publisher sample; the same book's vol. 2 sample does not print its table of contents, so vol. 2 has titles and pages but no translators.

## Open questions / not done

- OTP vol. 2 translators (publisher sample lacks the contents page); Synopsis vols. 2–3 (Brill TOC pages need a browser); Turretin vols. 1–3 (only pirated-looking PDFs found; a photo of the contents pages would be cleanest); Anselm *Major Works* (OUP contents page not reachable); *American Sermons* (LOA page has no list); *AI Apocalypse* (no published chapter list yet beyond the review summary); LCC 3 page numbers.
- Needs Parker's copyright-page check: the five flagged books above.
- LCC volumes are not attached to a "Library of Christian Classics" series (no such series row exists); creating it would be a separate decision.

## Superseded

None.
