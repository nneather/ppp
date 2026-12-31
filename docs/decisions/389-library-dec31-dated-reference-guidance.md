# 389 — Library: label dated reference works, and correct Metzger to the 2nd edition

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library correction

## Built

- Migration `20261231124819_library_dec31_dated_reference_guidance.sql` (applied via Supabase MCP `apply_migration`; DML only).
- Eight owned reference works labeled `citation_guidance = 'historic_only'`, each with a one-sentence note:
  - Trench, *Synonyms of the New Testament* (`5e6a79c5-3e55-4822-a537-8eca002cf0bf`): "Dated: written before the papyri discoveries and using an older word-study method, so cite NIDNTTE or BDAG instead."
  - Girdlestone, *Synonyms of the Old Testament* (`2563cb27-ece0-4d02-b5b1-f36954c72769`): "Dated: a 19th-century word study written before the papyri and Ugaritic discoveries and using an older word-study method, so cite HALAT or BDB instead."
  - Davidson, *The Analytical Hebrew and Chaldee Lexicon* (`5de28a63-75a9-4a0d-998c-3f57afa6c80d`): "Dated: an 1848 parsing lexicon superseded for citation by HALAT and BDB."
  - König, *Hebräisches und aramäisches Wörterbuch zum Alten Testament* (`574049ba-e506-4004-8598-293cf24d528e`): "Dated: a 1910 lexicon superseded for citation by HALAT and BDB."
  - Wigram, *The Englishman's Greek Concordance of the New Testament* (`7bc3a4c0-a48e-4682-a69b-53007d43fb36`): "Dated: keyed to the King James Version and the Textus Receptus, so for citation rely on BDAG or NIDNTTE, which follow the modern critical text."
  - Wigram, *The Englishman's Hebrew Concordance of the Old Testament* (`4de1bfe3-4fc5-42bb-adb2-271ccef664a1`): "Dated: keyed to the King James Version, so cite Even-Shoshan's A New Concordance of the Old Testament instead."
  - *The New Bible Dictionary*, ed. J. D. Douglas, 1962 1st ed. (`ee5415ca-512b-4b57-a670-d2409e50692a`): "Dated: the 1962 first edition was heavily revised in later editions, so cite the 1982 second edition instead."
  - Metzger, *The Text of the New Testament* (`e6b58063-60a8-48d4-934e-cb9f99b6bf33`): "Dated: the second edition (1968) is superseded by the fourth edition revised with Bart D. Ehrman (2005)."
- Metzger row corrected to the 2nd edition Parker owns: `edition` "2nd ed.", `year` 1968, `original_year` 1964, `publisher` "Clarendon Press" (was "Clarendon P."), `publisher_location` Oxford, `isbn` NULL (was 9780195166675, the 2005 4th edition).

## Decided

- Parker approved on 2026-12-31: "Go ahead and build it out. Don't worry about the note for TDNT ... And update Metzger to the second edition, which is what I own". Kittel's TDNT volumes are left unlabeled and without a note.
- Replacements named in the notes are works Parker owns: NIDNTTE, BDAG (3rd ed.), HALAT (Köhler–Baumgartner), BDB, Even-Shoshan, and the 1982 2nd edition of the *New Bible Dictionary*. Parker does not own the 2005 4th edition of Metzger, which is named because it is the edition that superseded his.
- `historic_only` keeps these books visible in Find sources with a badge (decision 387); nothing was removed or deleted.
- Metzger ISBN left NULL: the 2nd edition is recorded with two ISBNs, 9780198261582 (Oxford: Clarendon Press) and 9780195003918 (New York: Oxford University Press), and which printing or binding Parker owns is not known. A photo of his copyright page would settle it.
- `publisher_id` stays NULL: there is no Clarendon Press row in `publishers`, and the other Clarendon Press rows are also unlinked. No publisher rows were created.
- `original_year` 1964 follows the convention that a later edition records the first publication year.
- Every UPDATE is guarded by row id, title, `owned`, `deleted_at IS NULL`, and the prior values (Metzger) or a difference check (labels), so a rerun changes nothing.

## Schema changes

- `20261231124819_library_dec31_dated_reference_guidance.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- Which Metzger 2nd-edition printing Parker owns (Clarendon Press Oxford or Oxford University Press New York), which would decide the ISBN.
- The Metzger subtitle, *Its Transmission, Corruption, and Restoration*, is not stored (`subtitle` is NULL); left unchanged.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename was renamed to match (`20261231124819`).
- The ISBN that was stored on the Metzger row, 9780195166675, fails the ISBN-13 checksum; the 2005 4th edition is listed as 9780195161229 (paperback) and 0195166671 (hardcover).

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
