# 359 — Library: Library of Christian Classics series

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner: fewer asks; follow-up to [358](358-library-academic-core-contents.md))

## Built

- **Data** (`20261211030313_library_lcc_series.sql`, applied by the PPP bot): new `series` row *Library of Christian Classics*, abbreviation `LCC`, `include_in_citation = true`.
- Attached: *Christology of the Later Fathers* → LCC 3; *Spiritual and Anabaptist Writers* → LCC 25.
- Regression test `src/lib/library/turabian/__tests__/lcc-series.test.ts`:
  - Note: Edward R. Hardy and Cyril C. Richardson, eds., *Christology of the Later Fathers*, LCC 3 (Louisville, KY: Westminster John Knox, 2006), 55.
  - Bibliography: … *Christology of the Later Fathers*. Library of Christian Classics 3. Louisville, KY: Westminster John Knox, 2006.

## Decisions

- **No "26 volumes" stored.** `series` has no total-volumes column, and `books.total_volumes` must stay null on series volumes: the formatter treats `total_volumes > 1` as a multi-volume set and drops the series number (`formatSeriesSegment`).
- **Calvin, *Institutes* (McNeill/Battles, LCC 20–21) not moved.** A book has one `series_id`; those two rows already sit in the set-series "Institutes of the Christian Religion (McNeill/Battles)" (vol. 1/2 of 2, citation off), which the Calvin scripture index and `1:page` notes rely on. Moving them would turn notes into "LCC 20, 35" and lose the set volumes. Citing both ("2 vols., LCC 20–21") needs a code change (e.g. a separate series-number field).
- No other LCC volumes on the shelf (searched titles/publishers for Augustine, Luther, Zwingli/Bullinger, Melanchthon/Bucer, Aquinas, Early Christian Fathers, Alexandrian Christianity, Cyril of Jerusalem, medieval/scholastic volumes, Westminster/SCM imprints).

## Superseded

- 358 "LCC series not created" open item.
