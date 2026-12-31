# 403 — Library: articles of the *Dictionary of Jesus and the Gospels*, 2nd ed.

**Date:** 2026-12-31
**Module:** library, studies
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231134306_library_dec31_djg2_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- 175 articles added to the existing 2nd-edition book row (`b38db50f-53fc-40b4-9350-93c6cfa4ebfd`, IVP Academic / Inter-Varsity Press, 2013) as `essays`, with start and end pages. The book had no articles before. The 1st edition (1992, `09696579-b466-4440-bcac-8fb0b757d85c`) is not touched.
- 187 article-author links in `essay_authors`. Every article has at least one author. Eleven articles have two or three authors.
- 75 new people. 53 of the 128 contributors were already in the people registry and were reused, including name variants: David deSilva (David A. deSilva), Nijay Gupta (Nijay K. Gupta), Charles E. Hill (C. E. Hill), Michael W. Graves (Michael Graves), Craig S. Keener (Craig Keener), L. Scott Kellum (first name stored as "L. Scott") and Ben Witherington III (last name stored as "Witherington III").
- 2 Gold and Pearls candidates: Rich and Poor (800) and Women (1004).

## Decided

- Parker sent photos of the title page, the Contributors list (pp. xxvii–xxxi) and the Article Index (p. 1088), and asked for the articles to be added with authors, then for Gold and Pearls fits to be considered.
- Titles and start pages come from the Article Index. Authors come from the bold article titles at the end of each contributor bio. Bios that wrap across columns or pages were followed: Stephanie L. Black (Sign of Jonah), S. A. Cummins (John the Baptist), Joel B. Green (nine articles), Andy Johnson (Theological Interpretation of the Gospels) and Eckhard J. Schnabel (Apostle; Mission).
- A few bold titles differ slightly from the index and were matched to the index wording: "Elder" = Elders, "Cynics" = Cynics and Cynicism, "Priest and Priesthood" = Priests and Priesthood, "Ascension" = Ascension of Jesus, "Social Scientific Criticisms" = Social-Scientific Criticisms, "Post-Colonial Criticism" = Postcolonial Criticism, "African-American Criticism" = African American Criticism.
- Lidija Novakovic's bio lists "Israel; Mishnah; Typology". "Mishnah" is not an article in the index, so it was not added.
- `page_end` is the next article's start page minus 1. The last article, "Worship" (1018), has no following article in the photos, so its `page_end` is NULL.
- The book row already existed and was not changed. `citation_guidance` stays NULL on the book and the articles.
- Gold and Pearls: only strong fits were added. Near-misses, not added: Economics (219; broad economic background, less directly about wealth and luxury), Parables (651; the pearl parable is one of many), Bride, Bridegroom (95; wedding imagery, not adornment), Anointing (17), Family (262), Slave, Servant (869), Table Fellowship (925), Rome (810; Rome in the Gospels, not Revelation's Babylon).
- Every insert is guarded by a natural-key check, so a rerun changes nothing. Nothing was deleted.

## Schema changes

- `20261231134306_library_dec31_djg2_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The end page of "Worship" is unknown without a photo of the last page of the dictionary.
- What "Mishnah" in Lidija Novakovic's contributor bio refers to.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename uses the version recorded in `supabase_migrations.schema_migrations`.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
