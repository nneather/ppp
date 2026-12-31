# 409 — Library: clear DPL 1st ed. cautions where the 2nd edition has no corresponding article

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231143844_library_dec31_corresponding_article_guidance.sql` (applied via Supabase MCP `apply_migration`; DML only).
- Parker: "If there is no corresponding article in the second edition, then it should not be cautioned in the first."
- Reviewed the 34 DPL 1st ed. articles (`49ea390b-fbcb-4113-856d-6e02b411c08e`) that had been counted as overlapping only through a renamed or same-topic heading, including the three renamed matches among the 16 `historic_only` articles.
- Four rejected overlaps had `citation_guidance` set to NULL and `citation_guidance_note` cleared:
  - Death of Christ, previously matched to "Death" / "Atonement"
  - Emperors, Roman, previously matched to "Empire"
  - Expiation, Propitiation, Mercy Seat, previously matched to "Atonement"
  - Rewards, previously matched to "Almsgiving and Rewards"
- The other 30 renamed DPL matches are the same subject under a new name and were left unchanged, including Citizenship, Roman and Heavenly; Itineraries, Travel Plans, Journeys, Apostolic Parousia; and Rome and Roman Christianity.
- Exact-heading matches were left unchanged.
- Reviewed the DJG 1st ed. (`09696579-b466-4440-bcac-8fb0b757d85c`) renamed-heading overlaps, including the live rows after the signature-author correction (decision 408). None were rejected. No DJG row was changed.
- Gold and Pearls candidates from DPL 1st ed. were not changed. All 6 remain.

## Decided

- An overlap counts only when the 2nd edition has a genuinely corresponding article: the same subject under a new name. A neighboring or broader topic does not count, and neither does a related heading that merely shares a word.
- Death of Christ does not correspond to "Death" (a different, two-page topic) or to "Atonement" (a broader topic).
- Emperors, Roman does not correspond to "Empire".
- Expiation, Propitiation, Mercy Seat is a specific article on hilasterion, not the broader "Atonement" article.
- Rewards is only one part of the combined article "Almsgiving and Rewards".
- DJG renamed headings kept as corresponding: Abraham = Abraham, Isaac and Jacob; Apocalyptic and Apocalyptic Teaching = Apocalypticism and Apocalyptic Teaching; Ascension = Ascension of Jesus; Disciples and Discipleship = Disciples and Discipleship; Dreams = Dreams and Visions; Elder = Elders; Gentile = Gentiles; Gospel (Genre) = Gospel: Genre; Gospel (Good News) = Gospel: Good News; Gospels (Apocryphal) = Gospels: Apocryphal; Historical Jesus, Quest of = Quest of the Historical Jesus; Judaism = Judaism, Common; Kingdom of God/Kingdom of Heaven = Kingdom of God/Heaven; Life = Life, Eternal Life; Light = Light and Darkness; Love = Love, Love Command; Narrative Exegesis = Narrative Criticism; Priest, Priesthood = Priests and Priesthood; Sinner = Sin, Sinner; Sociological Approaches to the Gospels = Social-Scientific Criticisms; Temple Cleansing = Temple Act.
- Decision 408 is the open DJG 1st ed. signature-author correction (PR #134), so this change is 409.
- Only `citation_guidance` and `citation_guidance_note` are updated, and only on the four rejected DPL rows. The update is a no-op on rerun. Nothing was deleted.

## Schema changes

- `20261231143844_library_dec31_corresponding_article_guidance.sql` — DML only

## Open questions surfaced

- None

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
