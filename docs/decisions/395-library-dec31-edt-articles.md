# 395 — Library: articles of the *Evangelical Dictionary of Theology*, 3rd ed.

**Date:** 2026-12-31
**Module:** library, studies
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231132131_library_dec31_edt_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- The *Evangelical Dictionary of Theology* book row already existed (`b427ed80-62c7-4e00-856c-c39ae0594603`, Treier & Elwell eds, Baker Academic 2017, 3rd ed., ISBN 9781493410774). It was not changed.
- 1,060 articles added as `essays`, in Entries-list order. The Entries list has no page numbers, so `page_start` and `page_end` are NULL.
- 1,054 article-author links in `essay_authors`. 24 articles have two authors, because the Contributors list names the same article under each of them. 30 entries have no contributor listed and are stored without an author.
- 318 new people. 62 of the 380 contributors were already in the people registry and were reused: 45 by exact name, and 17 by a shorter or fuller form of the same name: Gleason L. Archer Jr. (Gleason Leonard Archer Jr.), Geoffrey W. Bromiley, F. F. Bruce (Frederick Fyvie Bruce), Philip W. Comfort (Philip Wesley Comfort), R. Laird Harris, Catherine C. Kroeger (Catherine Clark Kroeger), W. Harold Mare, John McRay (John R. McRay), A. Scott Moreau, Richard J. Mouw (Richard Mouw), John Theodore Mueller (J. Theodore Mueller), J. I. Packer (James I. Packer), Brian S. Rosner (Brian Rosner), Charles C. Ryrie (Charles Caldwell Ryrie), John Van Engen, Martin Jacob Wyngaarden (Martin J. Wyngaarden), and Stephen Motyer (Steve Motyer).
- 5 strong-fit articles added as candidates (`study_sources`, `usage = 'candidate'`) on the Gold and Pearls paper (`d402664b-ca63-48fe-8a90-9d2978c643c2`):
  - Virtue (DeYoung), Humility (White) and Worldliness and Otherworldliness (White), in "Potential articles: dress, gold & jewels".
  - Babylon (Schultz) and Jerusalem, New (Carson), in "Potential articles: Babylon, trade & New Jerusalem".

## Decided

- Parker sent photos on 2026-12-31: "Evangelical Dictionary of Theology (3rd edition)".
- Source: Parker's photos of the Contributors list (pp. 11–19) and the Entries list (pp. 965–972). Titles come from the Entries list; authors come from the Contributors list.
- Every article named on the Contributors pages appears in the Entries list. Four contributor readings were corrected against the list or a closer look: Douglas F. Kelly has "Irish Articles"; C. T. McIntire has "Fundamentalism" and "The Fundamentals"; M. Eugene Osterhaven has "Groningen Theology"; and the list also contains "Shenoute" and "Vengeance", which the first pass of the list missed.
- 30 entries in the list have no contributor: Federal Theology; Fox, George; Friends of God; Fruit of the Spirit; Hilary of Poitiers; Holy Spirit; Infant Salvation; Julian of Norwich; Lausanne Covenant; Melito of Sardis; Mercy; Merit; Metaphysics; Monism; Order of Salvation; Paschal Controversies; Photian Schism; Polytheism; Remonstrants; Salvation Army, The; Schwabach, Articles of; Socialism, Christian; Thérèse of Lisieux; Utilitarianism; Utrecht, Declaration of; Voluntarism; Watts, Isaac; Whitby, Synod of; Witness, Witnessing; Wittenberg, Concord of.
- Titles follow the Entries list, including accents: "Aulén, Gustaf Emanuel Hildebrand" and "Ricoeur, Paul" (the Contributors list prints "Ricœur, Paul"). Italic titles are stored as plain text.
- Same-name people kept separate because they are different people: David W. Gill (ethics) is not David William John Gill (archaeology); Philip Edgcumbe Hughes is not the existing "Philip Hughes"; William Childs Robinson is not William C. Robinson Jr.
- `citation_guidance` stays NULL on the book and the articles, as on the IVP dictionaries.
- Possible fits not added as candidates: Cardinal Virtues; Mammon; Poor, Poverty; Social Ethics; Male and Female; Head, Headship; Gender; Women, Ordination of; Marriage; Household Salvation; Fruit of the Spirit; Godliness.
- People inserts look up live rows by name, so a contributor already added by a parallel load is reused. Every insert is guarded by a natural-key check, so a rerun changes nothing. Nothing was deleted.

## Schema changes

- `20261231132131_library_dec31_edt_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None. The 30 entries without a contributor could be checked against the article signatures in the book itself.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename uses `20261231132131`.
- With NULL `page_start`, the articles rely on `created_at`, which is set 1 ms apart in Entries-list order.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
