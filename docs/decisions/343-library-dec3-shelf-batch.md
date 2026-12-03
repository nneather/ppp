# 343 — Library Dec 3 shelf batch

**Date:** 2026-12-03
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261203204216_library_dec3_shelf_batch.sql` (hosted push). Five paperbacks, two new series, three new people.
  - *Knowing Sin* — Mark Jones (new). Moody Publishers, Chicago, IL, 2022, `9780802425195`. Christian Living.
  - *The Person of Christ* — Stephen J. Wellum (new). New series **SSST** (*Short Studies in Systematic Theology*). Crossway, Wheaton, IL, 2021, `9781433569432`. Systematic Theology.
  - *Grace Alone* — Carl Trueman (reused). New series **FSS** (*The Five Solas Series*). Zondervan Academic, Grand Rapids, MI, 2017, `9780310515760`. Historical Theology.
  - *Healing What's Within* — Chuck DeGroat (reused). Tyndale House Publishers, Carol Stream, IL, 2024, `9781496483140`. Christian Living.
  - *Beyond Authority and Submission* — Rachel Green Miller (new). P&R Publishing, Phillipsburg, NJ, 2019, `9781629956114`. Applied Theology.
- *How Did They Read the Prophets?* (Shepherd, already in the library) was skipped. Its subtitle was left unchanged.

## Decided

- Owner answers 2026-12-03: 1a create Short Studies in Systematic Theology (like SSBT) and attach Wellum · 2b do not add Wellum to the Systematic Theology study set · 3a create The Five Solas Series and attach Trueman · 4a Grace Alone is Historical Theology · 5a Healing What's Within is Christian Living.
- SSST and FSS both have `include_in_citation` false and no volume numbers, matching SSBT.
- Carl Trueman is reused as stored (no middle name), even though some publisher pages print Carl R. Trueman.
- No new `publishers` rows. Moody Publishers, Crossway, Zondervan Academic, and P&R Publishing linked. Tyndale House Publishers is free text (not in the registry); location follows the two existing Tyndale rows (Carol Stream, IL). The imprint is Tyndale Refresh.
- No coverage rows. No set-member rows. `needs_review` false.

## Schema changes

- `20261203204216_library_dec3_shelf_batch.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- `author_display` shortens full middle names: Rachel Green Miller displays as "Rachel G. Miller". Initials are left as stored: "Stephen J. Wellum".
- The existing Shepherd row already had the subtitle *Early Jewish and Christian Interpretations* in the subtitle field. It was left alone.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Verified: 5 books, 2 series (`include_in_citation` false), 5 author links, 4 publisher links, 0 coverage, 0 set members
