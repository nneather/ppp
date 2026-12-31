# 408 — Library: DJG 1st ed. article authors corrected from end signatures

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231143614_library_dec31_djg1_signature_fixes.sql` (applied via Supabase MCP `apply_migration`; DML only).
- Follow-up to decision 404. DJG 1st ed. (`09696579-b466-4440-bcac-8fb0b757d85c`) now has 109 of 176 articles with authors (was 70), 110 author links.
- The 14 articles left blank in 404 now have authors: Anointing (Holly E. Hearon and Joel B. Green), Apocalyptic (Dale C. Allison Jr.), Bride, Bridegroom (David J. Williams), Child, Children (Stephen C. Barton), Fasting (Robert J. Banks), Glory (Gary M. Burge), Herodian Dynasty (Harold W. Hoehner), John the Baptist (Ben Witherington III), Justice, Righteousness (Scot McKnight), Logos (David H. Johnson), Mercy (David J. Williams), Peace (Timothy J. Geddert), Rhetorical Criticism (Duane F. Watson), Witness (Allison A. Trites).
- 12 of the 70 attributed articles carried the previous article's author and were corrected: Amen (Nancy Calvert-Koyzis → Gerald F. Hawthorne), Angels (Gerald F. Hawthorne → Maxwell J. Davidson), Disciples (Robert A. Guelich → Michael J. Wilkins), Divine Man/Theios Anēr (Michael J. Wilkins → Barry L. Blackburn), Faith (Robert J. Banks → R. T. France), Family (R. T. France → Stephen C. Barton), Farewell Discourse (Stephen C. Barton → R. Wade Paschal Jr.), Gentile (Douglas S. Huffman → Scot McKnight), Hypocrite (Max Turner → Robert H. Smith), Joy (J. Julius Scott Jr. → John Painter), Jubilee (John Painter → Robert B. Sloan), Last Supper (Michael O. Wise → Robert H. Stein).
- 25 more articles whose end signature is now identified got that author: Abraham (Nancy Calvert-Koyzis), Anti-Semitism (Jon A. Weatherly), Apostle (Colin Kruse), Bread (John Painter), Burial of Jesus (Joel B. Green), Canon (F. F. Bruce), Destruction of Jerusalem (Robert A. Guelich), Freedom (G. Franklin Shirbroun), Genealogy (Douglas S. Huffman), Gethsemane (Joel B. Green), Hellenism (Ruth B. Edwards), John, Gospel of (Marianne Meye Thompson), Josephus (J. Julius Scott Jr.), Judgment (Stephen H. Travis), Languages of Palestine (Michael O. Wise), Light (G. Franklin Shirbroun), Literary Criticism (Edgar V. McKnight), Matthew, Gospel of (Scot McKnight), Passion Narrative (Joel B. Green), Revolutionary Movements (Warren J. Heard Jr.), Samaritans (H. G. M. Williamson), Sociological Approaches to the Gospels (William R. Herzog II), Son of David (David R. Bauer), Triumphal Entry (Lynn A. Losie), Wisdom (Fred W. Burnett).
- 8 new people, named as in the 1st-edition contributor list: Holly E. Hearon, Maxwell J. Davidson, Robert H. Smith, Robert B. Sloan, Jon A. Weatherly, G. Franklin Shirbroun, Edgar V. McKnight, William R. Herzog II.
- Citation guidance against DJG 2nd ed. recomputed for every changed article: now 14 `historic_only`, 86 caution notes naming a different 2nd-edition author, 53 caution notes where the 1st-edition author is not verified, 23 with no overlap (was 9 / 55 / 89 / 23).

## Decided

- Parker checked the physical book: John the Baptist is by B. Witherington III, matching the end signature, and Anointing has two signatures, Hearon and "Greene". The snippets show "J. B. Green and H. E. Hearon" and no "Greene", so the second signature is Joel B. Green.
- A name printed right after an article heading is the end signature of the previous article, not a byline of the article it follows. Google Books snippets sometimes read that signature after the next heading or inside the next article's outline (Anointing, Divorce, Farewell Discourse, Last Supper). The signature sits after the article's bibliography and before its cross-reference lines and the next heading.
- Each of the 14 is the previous-article case for the conflicting name, except that Anointing is also co-authored: its end has two names. None of the 14 stayed blank.
- The 404 load took those after-heading names as bylines, which is why 12 attributed articles were off by one. Faith was attributed to Robert J. Banks from "ed. R. Banks" in its bibliography; its end signature is R. T. France.
- Wrong author links were repointed with UPDATE, only while they still pointed at the old person. No rows were deleted.
- Citation rules unchanged from 404: same heading and same author in the 2nd edition → `historic_only`; different author → caution note naming the 2nd-edition author; unknown author → caution note saying the author was not verified; no overlap → nothing. A co-authored or multi-author 2nd-edition article counts as the same author when the 1st-edition author is one of them.

## Schema changes

- `20261231143614_library_dec31_djg1_signature_fixes.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- 67 DJG 1st-edition articles still have no author because no end signature was found in the snippets.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
