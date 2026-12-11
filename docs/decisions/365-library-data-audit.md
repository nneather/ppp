# 365 — Library data audit (duplicates, ISBNs, publishers, people)

**Date:** 2026-12-11
**Module:** library
**Tracker session:** ad-hoc data cleanup (overnight audit)

## Built

- Migration `20261211135511_library_data_audit.sql` (hosted). DML only, idempotent.
  - **Publishers (additive):** 10 new registry imprints: Harvard University Press, W. W. Norton, Houghton Mifflin, HarperCollins, Dover Publications, Kregel Publications, Jewish Publication Society, Concordia Publishing House, Yale University Press, Indiana University Press. About 92 books whose free-text publisher matched a registry name or alias were linked (same `normalize_publisher_text` rule as 033; unique matches only). That includes 5 Eerdmans, 3 Tyndale House Publishers and 1 Hodder & Stoughton Ltd that had been missed. Book-level publisher text and city overrides were left alone.
  - **Blank cities:** filled only where every other book with the same unlinked publisher text uses one city (Simon & Schuster, Bantam, Abingdon, The Book League of America). Fortress Press skipped (341).
  - **ISBNs:** two wrong-book ISBNs replaced, both confirmed on Open Library by title and author.
    - *Recovering Eden: Ecclesiastes* 9781596384484 (was *Our Creed*) → 9781596384682.
    - *Faith in the Face of Apostasy* 9780875526089 (was Powlison's *Seeing with New Eyes*) → 9780875526508.
  - **Years and publisher from an exact ISBN match:** *Persons* 2006, *Sancti Romani Melodi cantica* 1997, *Orthodoxy* (Lumen/CreateSpace) 2018. *From Paradise to the Promised Land* gets publisher Baker Academic.
  - **People (5 merges, `merged_into_id` + soft-delete, links moved):** Thomas à Kempis, Leigh Hunt, Ralph Waldo Emmerson → Emerson, Ben Witherington → Ben Witherington III, "Van Dixhoorn" → Chad Van Dixhoorn. Alternate spellings are kept in `aliases`. Title typo fixed: *Collected Works of Ralph Waldo Emerson*.

## Decided

- All 1,148 ISBNs pass their checksums. None are ISBN-10 and none carry punctuation. All were checked against Open Library: 1,068 matched, 24 were not found, 56 differed.
- **No true duplicate books were found.** Pairs of same title + author are separate editions or separate copies: the Gospel in Life, Hobbit and Two Towers second copies were confirmed in 341, plus *Getting the Message* 1st and rev., *Dictionary of Jesus and the Gospels* 1st and 2nd, *Exegetical Fallacies*, *Robert's Rules*, *City of God* and *Orthodoxy*. Nothing was merged.
- Not changed, deliberately: shared ISBNs on Lost Tales 1/2 and Foundation/Second Foundation (deferred to shelf barcode in 194); the Idiot AST row (Batuman's *Budala* ISBN; Parker's); people pairs that are different people (Raymond Brown / Raymond E. Brown, Margaret Mitchell / Margaret M. Mitchell, John Collins / John J. Collins / C. John Collins, John Townsend / John T. Townsend, Fred Anderson / Frederick Lincoln Anderson, the two John Owens, the two James Thomsons, Paul D. / Paul E. Miller).
- Many rows keep an original publisher and year with a reprint, audio or foreign-edition ISBN. Left as is without the physical copy.

## Schema changes

- None (DML only).

## Open questions surfaced

- Foreign-language ISBNs on English-titled rows (probably Goodreads imports): *Castaways of the Flying Dutchman* (Finnish), *Muddle Earth* (Polish), *The Silver Chair* (Chinese), *The Four Loves* (Spanish), *Evil Under the Sun* (French), *The Signal and the Noise* (Turkish), *Where the Crawdads Sing* (German), *Reflections on the Psalms* (German), *The Two Towers* (Japanese).
- *Ecclesiastical History* (Mason & Lane, Methodist Episcopal) carries a 1966 NYU Press ISBN.
- *Execution* (Bossidy/Charan) has the ISBN of Drucker's *The Effective Executive*, with year 1967.
- *Work* and *Work: That Makes a Difference* (Doriani): one book or two copies/editions?
- NIBC rows (*1 and 2 Samuel*, *1, 2, and 3 John*, *2 Corinthians*) say Hendrickson but carry Baker-era ISBNs.

## Surprises

- First apply attempt hit a schema_migrations version collision with a concurrent worker's migration; it rolled back cleanly and the retry assigned 20261211135511.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
