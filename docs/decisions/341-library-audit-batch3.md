# 341 — Library audit batch 3

**Date:** 2026-12-02
**Module:** library
**Tracker session:** ad-hoc data cleanup (audit 2026-12-02, follow-up to 340)

## Built

- Migration `20261202212525_library_audit_batch3.sql` (hosted push). DML only.
  - ***Fahrenheit 451*** (1a): the Simon & Schuster 1953 row is kept with `copy_count` 2. The wrong-match Adelphi row (9788496075856) had its accepted genre proposal moved over and was soft-deleted. Ray Bradbury was already on the kept row.
  - ***God Behaving Badly*** (2a): IVP paperback 9780830838264, publisher IVP (linked), Downers Grove, IL.
  - **MacLaren** (EHS): retitled *Expositions of Holy Scripture: Genesis, Exodus, Leviticus and Numbers*. No volume number.
  - **Sklar *Leviticus*:** year 2014.
  - ***The Qur'an in Context*:** article added.
  - ***Living the Christian Year*:** subtitle *Time to Inhabit the Story of God*.
  - **Schopenhauer *Essays and Aphorisms*:** the catalog credit line was removed from the subtitle. A new person, R. J. Hollingdale, was added as translator (sort 2).
  - **Blank cities:** 36 owned books. One took its publisher's registry default. 35 took the only city every other book with the same publisher text uses: Dover, Deutsche Bibelgesellschaft, Library of America, Mohr Siebeck, NavPress, Apollos and others.
  - **Author names:** 13 people now keep their full given names in `first_name`, and particles sit with the last name, so the display no longer shortens them to initials:
    - Johann Wolfgang von Goethe, Georg Wilhelm Friedrich Hegel, Carl von Clausewitz and Alexis de Tocqueville
    - Arthur Conan Doyle and Thomas More (the "Sir" was dropped)
    - Karen B. Westerfield Tucker, Ernest De Witt Burton, Mario A. Di Cesare, Fenton John Anthony Hort and Heinrich Graf von Lützow
    - F. Scott Fitzgerald and L. Frank Baum
  - **Subtitle split** (10a): 115 titles of the form `Title: Subtitle` were split at the first colon into title and subtitle.

## Decided

- Owner answers: 1a, 2a, 3–9 yes, 10a, 11 yes.
- 11: the two copies each of *The Hobbit*, *The Two Towers* and *The Gospel in Life* are real. No change.
- ***Treasury of David***: the owner says it is a 3-volume set. The three rows disagree on edition: MacDonald 1881 with no ISBN; Hendrickson with a Baker-prefix ISBN; MacDonald with a Thomas Nelson-prefix ISBN. They were **not changed**. Publisher, year and ISBN must come from the copyright page before the rows become volumes 1–3.
- Fortress Press books kept a blank city. The press moved from Philadelphia to Minneapolis, so one city can't be assumed: *Historical Commentary on the Augsburg Confession* and *A Short Introduction to the Hebrew Bible*.
- Not split (42 titles). The colon there isn't a plain subtitle:
  - a Bible passage in the subtitle (Carson / Lloyd-Jones shape)
  - a volume or part label
  - an edition statement
  - a credit
  - a series-style "Name: Writings" title
  - text that needs a human look

  The titles:
    - Christianity & Liberalism: 100th Anniversary Edition
    - Leadership on the Line, With a New Preface: Staying Alive Through the Dangers of Change
    - Dispensationalism: Revised and Expanded
    - Reporting World War II: Part One
    - A History of Christianity: Readings in the History of the Church vol. 1 The Early and Medieval Church
    - The Story of Christianity, Vol. 1: The Early Church to the Dawn of the Reformation
    - Jesus and the Gospels, Third Edition: An Introduction and Survey
    - Holy Bible: New American Standard Reference Edition/Thinline
    - Creeds, Confessions, and Catechisms: A Reader's Edition
    - Confessions, Volume II: Books 9–13
    - Odyssey, Volume II: Books 13–24
    - Manual for Writers of Research Papers, Theses, and Dissertations, Ninth Edition: Chicago Style for Students and Researchers
    - Odyssey, Volume I: Books 1–12
    - Iliad, Volume II: Books 13–24
    - Greek-English Lexicon of the New Testament: Based on Semantic Domains, Volume 1: Introduction and Domains
    - Greek-English Lexicon of the New Testament: Based on Semantic Domains, Volume 2: Indices
    - Discourses, Volume I: Books 1–2
    - Discourses, Volume II: Books 3–4. Fragments. The Encheiridion
    - Faith in the Face of Apostasy: Elijah & Elisha
    - American Sermons: The Pilgrims to Martin Luther King Jr.
    - Thomas Jefferson: Writings
    - John Marshall: Writings
    - George Washington: Writings
    - Confessions, Volume I: Books 1–8
    - Familiar Quotations: 16th Edition
    - Theology of the New Testament: Complete in One Volume
    - The Story of Christianity, Vol. 2: The Reformation to the Present Day
    - Reporting World War II: Part Two
    - Der erste Brief an die Korinther Teilband 3: 1 Kor 11,17–14,40
    - The Silmarillion: Illustrated by J.R.R. Tolkien
    - Knowing God through the Old Testament: Three Volumes in One
    - Fighting Fire with Fire: Community Formation in 1 Corinthians 12–14
    - Showing the Spirit: A Theological Exposition of 1 Corinthians 12–14
    - Abraham Lincoln: Speeches and Writings 1859–1865
    - Recovering Eden: Ecclesiastes
    - Life in the Spirit in Marriage, Home & Work: An Exposition of Ephesians 5:18–6:9
    - Robert's Rules of Order: Newly Revised in Brief
    - Robert's Rules of Order: Newly Revised
    - Gustav Mahler: Symphonies Nos. 1 and 2 in Full Score
    - Christopher Marlowe Four Plays: Tamburlaine, Parts One and Two; The Jew of Malta; Edward II; Dr. Faustus
    - Work: That Makes a Difference
    - The Air We Breathe: How We All Came to Believe in Freedom, Kindness, Progress, and Equality (Discover the Christian roots of the values we prize in western society)
- Scholars with an initial plus a middle given name (I. Howard Marshall, J. Gresham Machen, C. John Collins, O. Palmer Robertson and about 20 more) still display as e.g. "I. H. Marshall". This is the same fix as the 13 above, but it was outside the approved list, so it is left for the owner.

## Schema changes

- `20261202212525_library_audit_batch3.sql`: DML only. One new `people` row (R. J. Hollingdale).

## New components / patterns added

- None

## Open questions surfaced

- *Treasury of David*: edition details for the three volumes.
- Initial-plus-middle-name scholars (see above).
- Typos visible in the newly split subtitles: "Eletism", "Messsage", "Narcissim", "Abuise", "Surpreme".

## Surprises (read these before the next session)

- The blank-city counts moved from 3 + 39 to 1 + 37 because batch 2 had already filled some, and 2 Fortress rows were skipped.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: Fahrenheit copy_count 2 and the duplicate soft-deleted; translator row present; 13 names updated; 43 `: ` titles left, all of them on the skip list
