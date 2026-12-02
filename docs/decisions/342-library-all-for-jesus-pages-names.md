# 342 — All for Jesus pages, appendices, scholar names, typos

**Date:** 2026-12-02
**Module:** library
**Tracker session:** ad-hoc data cleanup (follow-up to 336 and 341)

## Built

- Migration `20261202214623_library_all_for_jesus_pages_and_name_fixes.sql` (hosted push). DML only.
  - ***All for Jesus*** (Covenant Seminary 50th anniversary), from the owner's photos of the table of contents:
    - **Page ranges:** all 22 essays now have them, each ending one page before the next item starts (Perry 371–378). Collins changed from 333–359 to 333–362 under the same rule.
    - **Titles corrected to the printed contents:**
      - *By His Grace, for His Glory* (was "For")
      - *…Moving Beyond the Merely Prophetic…* (was "beyond")
      - *Pastoral Learning After Seminary* (was "after")
      - *The Lord Is Against Me! A Sermon on the Book of Ruth* (dropped the colon after "!")
    - **Authors:** all match. Bylines stay mapped as in 336: Zachary W. Eswine → Zack Eswine, Michael Williams → Michael D. Williams, Robert W. Burns → Bob Burns (alias).
    - **Appendices added as essays:**
      - A. *Faculty Bibliographies: Professors Calhoun, Jones, and Vasholz*, pp. 379–390, by Stephen G. Jamieson and James C. Pakala
      - B. *Succession of Presidents, Faculty, and Trustees, 1956–2005*, pp. 391–402, by Wayne Sparkman

      Three new people rows were created for these authors; none existed before.
  - **Scholar names** (owner yes): 24 people whose first name was an initial and whose middle name was the given name they use now keep both in `first_name` with the middle name cleared. Examples: I. Howard Marshall, J. Gresham Machen, C. John Collins, H. Richard Niebuhr, O. Palmer Robertson, T. Desmond Alexander, J. Ramsey Michaels, V. Philips Long. The display no longer shortens them to "I. H. Marshall".
  - **Typos** (owner yes): Messsage → Message, Eletism → Elitism, Narcissim → Narcissism (title), Abuise → Abuse, Surpreme → Supreme.

## Decided

- **Appendices:** the library had no earlier appendix-as-essay rows, so this sets the precedent. Signed appendices with page ranges are entered as essays. The preface and index were not entered.
- Quotes stay straight and titles carry no italic markup, matching the existing convention: there are 0 curly quotes in titles anywhere. *Religious Affections* is therefore plain text.
- Essay title capitalization follows the printed contents.

## Schema changes

- `20261202214623_library_all_for_jesus_pages_and_name_fixes.sql`: DML only. Adds three people and two essays.

## New components / patterns added

- Appendices as essays (see Decided).

## Open questions surfaced

- None

## Surprises (read these before the next session)

- None

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only, so `gen-types` was skipped
- [x] Verified: the book has 24 essays, all with pages and authors; 0 initial-plus-middle people remain; 0 typo matches remain
