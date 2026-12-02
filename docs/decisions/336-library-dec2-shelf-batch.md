# 336 — Library Dec 2 shelf batch

**Date:** 2026-12-02
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261202202531_library_dec2_shelf_batch.sql` (hosted push). Ten books, one new series, 26 essays.
  - *All for Jesus: A Celebration of the 50th Anniversary of Covenant Theological Seminary* — eds. Robert A. Peterson (new) & Sean Michael Lucas. Mentor, Fearn, 2006, `9781845501396`. Theology, edited volume. 22 essays.
  - *Christianity at the Crossroads: How the Second Century Shaped the Future of the Church* — Michael J. Kruger (new). IVP Academic, Downers Grove, IL, 2018, `9780830852031`. Church History.
  - *Habits of the Household: Practicing the Story of God in Everyday Family Rhythms* — Justin Whitmel Earley (new). Zondervan, Grand Rapids, MI, 2021, `9780310362937`. Christian Living.
  - *The Common Rule: Habits of Purpose for an Age of Distraction* — Earley. Expanded edition, IVP, Downers Grove, IL, 2023 (`original_year` 2019), `9781514006924`. Christian Living.
  - *A Heart Aflame for God: A Reformed Approach to Spiritual Formation* — Matthew C. Bingham (new). Crossway, Wheaton, IL, 2025, `9781433592621`. Christian Living.
  - *You're Only Human: How Your Limits Reflect God's Design and Why That's Good News* — Kelly M. Kapic. Brazos Press, Grand Rapids, MI, 2025 (`original_year` 2022), `9781587437038`. Christian Living.
  - *Infinite Jest* — David Foster Wallace (new). Back Bay Books 30th anniversary paperback, New York, NY, 2026 (`original_year` 1996), `9780316602921`. Foreword by Michelle Zauner (not recorded; no foreword role). Literature.
  - *Two Views on Women in Ministry* — ed. James R. Beck (new). Revised edition, Zondervan, Grand Rapids, MI, 2005, `9780310254379`. Biblical Theology, edited volume. New series **Counterpoints**. Four essays: Linda L. Belleville (new), Craig L. Blomberg, Craig Keener, Thomas R. Schreiner.
  - *Evangelical Truth: A Personal Plea for Unity, Integrity and Faithfulness* — John Stott. IVP, Downers Grove, IL, 1999, `9780830822225` (ISBN-10 `0830822224`). Theology.
  - *A Textual Commentary on the Greek New Testament: A Companion to the Sixth Edition of the United Bible Societies' Greek New Testament* — H. A. G. Houghton (new). Deutsche Bibelgesellschaft, Stuttgart, 2025, `9783438053312`. Greek Language Tools, reference.
- Existing *Show Them No Mercy* (Gundry, not owned) moved into **Counterpoints**.

## Decided

- Owner answers 2026-12-02: 1a Common Rule is Christian Living, expanded edition · 2 Infinite Jest is the 30th anniversary edition · 3a Stott is the 1999 IVP US printing · 4a Two Views lists Beck as sole editor · 5b create Counterpoints and attach Show Them No Mercy · 6b add All for Jesus essays · 7a Bingham is Christian Living.
- Counterpoints has no SBL abbreviation. Abbreviation is the full word (Hermeneia style). `include_in_citation` left at default true. No volume numbers.
- All for Jesus essay titles follow the library catalog contents note (MARC 505, OCLC 70247271), with leading articles restored and title case. Appendices (faculty bibliographies; presidents, faculty and trustees list) are not essays and were skipped.
- Essay pages blank, except Collins pp. 333–359 (Covenant Seminary citation guide). Two Views pages blank on purpose.
- Byline matches: Zachary W. Eswine → existing Zack Eswine; Michael Williams → Michael D. Williams (*Far as the Curse Is Found*); Donald C. Guthrie → existing Donald Guthrie (*Resilient Ministry*); Richard Winter (*When Life Goes Dark*), Jerram Barrs, Bryan Chapell, Hans F. Bayer, David W. Chapman, C. John Collins, Jay Sklar reused.
- Houghton is on NT language tools by the genre rule. No set member rows. No coverage rows this batch. `needs_review` false.
- No new `publishers` rows. Mentor, Back Bay Books and Deutsche Bibelgesellschaft are free text.

## Schema changes

- `20261202202531_library_dec2_shelf_batch.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- All for Jesus essay page ranges (only Collins known). Fill from the physical copy.

## Surprises (read these before the next session)

- The co-editor's 2006 blog list and the catalog differ. Catalog: "Gospel-Centered Worship" (blog: Christ-Centered), "Religious Affections and Its" (blog: in its), sermon on John 13:1–17 (blog: 3:1–17). Catalog wording used.
- Existing person `Bob | Tasha Chapmam | Burns` is a garbled author row on *Resilient Ministry* (Bob Burns, Tasha Chapman). Not reused or fixed; a new Robert W. Burns was created for his essay. Worth a cleanup merge.
- `author_display` shortens middle names: "David F. Wallace", "Justin W. Earley".

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Verified: 10 books, 26 essays with 26 author links, Counterpoints has 2 books
