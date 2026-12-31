# 404 — Library: articles of the *Dictionary of Jesus and the Gospels*, 1st ed. (1992)

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231135640_library_dec31_djg1_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- 176 articles added to the existing 1st-edition book row (`09696579-b466-4440-bcac-8fb0b757d85c`, InterVarsity Press, 1992) as `essays`, with start and end pages. The book had no articles before. The 2nd edition (2013) is not touched.
- 70 article-author links in `essay_authors`. The other 106 articles are left without an author.
- 9 new people: Carol D. Howard, Clarice J. Martin, Douglas S. Huffman, Jonathan M. Lunde, Mark A. Elliott, M. Robert Mulholland Jr., R. Wade Paschal Jr., Stephen C. Farris, William L. Kynes. Nancy L. Calvert was reused as the existing Nancy Calvert-Koyzis (same person; she published under Calvert in 1992).
- Citation guidance against DJG 2nd ed. (2013): 9 `historic_only`; 55 caution notes naming a different 2nd-edition author; 89 caution notes where the 2nd edition has the topic but the 1st-edition author was not verified; 23 with no overlap (no label, no note).
- No Gold and Pearls candidates added.

## Decided

- Parker sent photos of the title page, the List of Contributors (pp. xxiii–xxv) and the Articles Index, and asked for the 1st edition to be treated like the DPL 1st edition: same heading and same author in the 2nd edition → `historic_only`; same heading, different author → caution note naming the 2nd-edition author; same heading, 1st-edition author unknown → caution note saying the author was not verified; no overlap → nothing.
- The 1st-edition contributor list gives names only, no article attributions, except translator Robert W. Yarbrough (Archeology and Geography; Galilee; Teacher). Those three are credited to Rainer Riesner, confirmed by his publication list. Yarbrough is not linked.
- Authors otherwise come from the names printed in the book, read through Google Books snippet search of the 1992 edition. The signature at the end of an article (after its bibliography) names that article's author; a published excerpt of "Blasphemy" signed G. H. Twelftree confirmed this placement. Some articles also print a byline under the heading.
- In 14 articles the byline under the heading and the end signature point to different people: Anointing, Apocalyptic, Bride, Bridegroom, Child, Children, Fasting, Glory, Herodian Dynasty, John the Baptist, Justice, Righteousness, Logos, Mercy, Peace, Rhetorical Criticism, Witness. Their authors are left empty, as are articles where no signature was found.
- Renamed headings treated as overlaps: Abraham = Abraham, Isaac and Jacob; Apocalyptic and Apocalyptic Teaching = Apocalypticism and Apocalyptic Teaching; Ascension = Ascension of Jesus; Disciples and Discipleship = Disciples and Discipleship; Dreams = Dreams and Visions; Elder = Elders; Gentile = Gentiles; Gospel (Genre) = Gospel: Genre; Gospel (Good News) = Gospel: Good News; Gospels (Apocryphal) = Gospels: Apocryphal; Historical Jesus, Quest of = Quest of the Historical Jesus; Judaism = Judaism, Common; Kingdom of God/Kingdom of Heaven = Kingdom of God/Heaven; Life = Life, Eternal Life; Light = Light and Darkness; Love = Love, Love Command; Narrative Exegesis = Narrative Criticism; Priest, Priesthood = Priests and Priesthood; Sinner = Sin, Sinner; Sociological Approaches to the Gospels = Social-Scientific Criticisms; Temple Cleansing = Temple Act.
- Not treated as overlaps: Gospels (Historical Reliability) (no 2nd-edition equivalent; Historicisms and Historiography and Gospels, History of Interpretation are different topics), Literary Criticism vs Narrative Criticism, Liberation Hermeneutics vs Feminist and Womanist Criticisms, Service vs Slave, Servant, Mary's Song / Simeon's Song / Zechariah's Song vs Songs and Hymns.
- Where the 2nd edition kept the 1st-edition author as one of several authors (Chronology, Elder, Lord, Typology), the article is `historic_only`.
- Gold and Pearls: no strong fit added. Rich and Poor and Women are clear topics, but the 2nd-edition versions are already candidates. Prostitute (643) is a one-page article on prostitutes in the Gospels, not on adornment or the Babylon harlot. Taxes and Benefactor are background only.
- Every insert is guarded by a natural-key check, so a rerun changes nothing. Nothing was deleted.

## Schema changes

- `20261231135640_library_dec31_djg1_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- 106 DJG 1st-edition articles have no author, including the 14 where the printed byline and end signature disagree. A photo of those article openings or endings would settle them.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename uses the version recorded in `supabase_migrations.schema_migrations`.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
