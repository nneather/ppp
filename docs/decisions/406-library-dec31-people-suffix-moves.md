# 406 — Library: move generational suffixes into the people suffix field

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library cleanup

## Built

- Migration `20261231141436_library_dec31_people_suffix_moves.sql`.
- Moved the suffix out of `people.last_name` into `people.suffix` for Ben Witherington III, Irwyn L. Ince Jr., Robert Smith Jr. and Henry M. Robert III. Stored as elsewhere: `Jr.` with a period, `III` without one.
- Short author displays omitted `people.suffix`, both in the app (book cards, article search, people settings, library filters, resource sets, duplicate warnings, audit log) and in the database function `library_compute_author_display`, which fills `books.author_display`. All of them now append the suffix. Cached author lines were refreshed for every book linked to a person with a suffix.
- Full name displays already included the suffix: book and article detail, citations, person pickers and person search. Sorting people by surname now uses the surname alone; bibliography sorting uses the parsed fields.

## Decided

- Parker confirmed on 2026-12-31 that these pairs remain separate people:
  - Philip Hughes (`b446cc57`): the Catholic historian (1895–1967), author of *A Popular History of the Reformation*.
  - Philip Edgcumbe Hughes (`40f94d33`): the Anglican theologian.
  - William Childs Robinson (`8231902d`) and William C. Robinson Jr. (`7db386ae`): father and son.
- `public.people` has no notes field, so these distinctions are recorded here rather than in the registry. No schema change was made for notes.

## Schema changes

- `20261231141436_library_dec31_people_suffix_moves.sql` — replaces `library_compute_author_display` (same signature and privileges) and updates data.

## New components / patterns added

- None

## Open questions surfaced

- None
