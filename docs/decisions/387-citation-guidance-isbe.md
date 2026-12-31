# 387 — Citation guidance, and dated ISBE articles marked and cleared from Gold and Pearls

**Date:** 2026-12-30
**Module:** library, studies
**Tracker session:** ad-hoc (Parker, Dec 30, 2026, 10:15 PM CT)

## Built

- Migration `20261231044728_citation_guidance.sql` (schema, additive): nullable `citation_guidance` (`recommended` / `historic_only` / `avoid`, CHECK) and `citation_guidance_note` on `public.books` and `public.essays`. No RLS change.
- Migration `20261231044804_library_dec30_isbe_citation_guidance.sql` (DML, idempotent): marks the 5 ISBE volumes and all 6,837 ISBE articles, and soft-removes 25 ISBE candidates from the Gold and Pearls paper.
- UI: book page shows a "For new papers:" badge and note; the article list on the book page shows a compact badge and note per article; the paper "Add source" article search shows a compact badge.
- Suggestions: Find sources leaves out `avoid` books and articles (an article with no guidance follows its book) and badges `historic_only` hits. The import checklist moves `avoid` rows to its opt-in "Not included" list. Sermon default attach and MCP `suggest_sources` skip `avoid`. Sources already attached are never hidden. Library search, passage search, by-book and the sermon commentary shelf still list everything.
- `src/lib/types/database.ts`: the four new columns added (a full regenerate also rewrites unrelated generator-version output, so only the new columns were added).

## Decided

- Parker asked: "is there a way for you to mark which articles are helpful and which are not in ppp for the future and to clear out old ones in the potential sources for the pearls paper?"
- Nothing existing fit: `books.rating` is a 1–5 star rating and `essays` has no note field, so the new field was added.
- ISBE volumes (1929 Orr edition, 1955 Eerdmans reprint): book-level `historic_only` with a note saying it is dated, to be used only for historic doctrinal articles, and naming the revised Bromiley ISBE (1979–88), ABD, NIDNTTE, BDAG, DLNTD and DNTB as better sources.
- Articles: 174 doctrinal or theological articles marked `historic_only`; the other 6663 (historical, geographical, archaeological, realia, lexical, biographical, and short word glosses) marked `avoid`. Classification was by article title and author, not by reading every article.
- `historic_only` articles: Abraham’s Bosom (James Orr); Absolution (Henry E. Jacobs); Accommodation (Louis Matthews Sweet); Accountability (James Stalker); Adoption; Advocate (Edgar Y. Mullins); Agape; Angel; Anthropology (Johannes I. Marais); Anthropomorphism (James Lindsay); Antichrist; Apostasy; Apostle (J. C. Lambert); Apostles’ Creed (James Orr); Ascension (William Henry Griffith Thomas); Assurance; Atheism (Jacob W. Kapp); Atonement (1) (William Owen Carver); Atonement (2); Authority; Baptism (1) (A. T. Robertson); Baptism (2) (Thomas M. Lindsay); Baptism (3); Baptism for the Dead (Thomas Rees); Baptism of the Holy Spirit (Edgar Y. Mullins); Baptismal Regeneration (James Orr); Beatitudes; Bible (James Orr); Biblical Theology (James Lindsay); Bishop (Henry E. Dosker; Arthur Lowndes); Body of Death (Henry E. Dosker); Canon (1); Canon (2) (James S. Riggs); Christ, Offices; Christ, the Exaltation; Christianity (John Dickie; James Orr); Christs, False (James Orr); Church (J. C. Lambert); Church Government; Comforter (Edgar Y. Mullins); Communion; Communion with Demons (Louis Matthews Sweet); Confession (Henry E. Jacobs); Conscience (James Stalker); Conversion (John L. Nuelsen); Covenant (1); Covenant (2) (David Foster Estes); Covenant (3); Creation (1) (James Lindsay); Creation (2) (James Lindsay); Creed (Archibald Alexander); Cross (Henry E. Dosker); Death (1) (Herman Bavinck); Demonology (Louis Matthews Sweet); Dispensation; Doctrine; Elect (Robert Law); Election; Eschatology (1) (James Orr); Eschatology (2) (Geerhardus Vos); Eternal (James Lindsay); Ethics (1) (Archibald Alexander); Ethics (2); Evangelist (James M. Gray); Everlasting (James Orr); Evolution (1) (Andrew C. Zenos); Expiation; Faith; Fall (William Lindsay Walker); Father, God the (James Orr); Foreordain (James Orr); Forgiveness; Gehenna (Geerhardus Vos); Glory (Walter R. Betteridge); Gnosticism (John Rutherfurd); God (Thomas Rees); God, Image of (James Orr); Godhead (B. B. Warfield); Godliness (James Orr); Gospel; Grace (Burton Scott Easton); Guilt (Harris Franklin Rall); Hades (Geerhardus Vos); Heaven; Hell (James Orr); Holiness (J. C. Lambert); Holy Spirit (Edgar Y. Mullins); Hope (Burton Scott Easton); Humility (William Lindsay Walker); Illumination (Burton Scott Easton); Immanuel (Arthur Walwyn Evans); Immortal (James Orr); Imputation (Caspar Wistar Hodge); Inspiration (B. B. Warfield); Intercession; Intercession of Christ; Jesus Christ (James Orr); Judgment, Day of (John Rutherfurd); Judgment, Last (Burton Scott Easton); Justice (Harris Franklin Rall); Justification; Kenosis (Burton Scott Easton); Keys (William Owen Carver); King, Christ as; King, Kingdom (S. D. Press); Lamb of God; Last Days (Geerhardus Vos); Logos (Archibald Alexander); Lord’s Day (Burton Scott Easton); Lord’s Supper (Henry Riley Gummey; Henry E. Dosker); Love; Man (Robert Alexander Webb; James Orr); Man, Natural (Robert Alexander Webb); Mercy; Messiah; Millennium; Ministry (Thomas M. Lindsay); Miracle; Mystery; Obedience of Christ; Omnipotence (Geerhardus Vos); Omnipresence (Geerhardus Vos); Omniscience (Geerhardus Vos); Paraclete (Edgar Y. Mullins); Parousia (John Theodore Mueller); Perseverance (S. Angus); Person (William Lindsay Walker; B. B. Warfield); Power of Keys (John Rutherfurd); Prayer; Predestination (James Lindsay); Prison, Spirits in (James Orr); Prophecy; Providence; Punishment (James Orr); Ransom; Reconcile; Regeneration (John L. Nuelsen); Repentance; Reprobate (Geerhardus Vos); Retribution; Revelation (James Orr); Righteousness; Sacraments (J. C. Lambert); Saints (David Foster Estes); Salvation (Burton Scott Easton); Sanctification (Harris Franklin Rall); Satan (1) (Louis Matthews Sweet); Satan (2); Saviour (Burton Scott Easton); Scripture (James Orr); Sheol (James Orr); Sin; Sinlessness; Son (James Stalker); Sons of God (James Crichton); Soul; Spirit (Johannes I. Marais); Temptation of Christ (Melvin Grove Kyle); Trinity (Herman Bavinck; B. B. Warfield); Truth (William Owen Carver); Unchangeable; Virgin-Birth (Burton Scott Easton); Wisdom of God (Burton Scott Easton); Witness of the Spirit; World (1) (James Orr); Worship; Wrath (William Evans); Coming, Second (Henry E. Jacobs); Eternity (James Lindsay); Evil One (David Roberts Duncan); Immutability; Infinite (James Orr); Self-Righteousness; Wisdom (Burton Scott Easton).
- Gold and Pearls paper (`d402664b-ca63-48fe-8a90-9d2978c643c2`): 25 ISBE candidates soft-removed (`study_sources.deleted_at`), none deleted: Adorn (1); Apparel (1); Babylon in the Nt (1); Braided (1); Dress (2); Gold (2); Hair (2); Harlot (2); Headdress (2); Jewel (3); Linen (3); Meekness (3); Merchandise (3); Onyx (4); Ornament (4); Precious (4); Purple (4); Quiet (4); Shamefastness (4); Silk, Silkworm (4); Stone (5); Topaz (5); Trade (5); Wealth (5); Woman (5). None is a doctrinal article. The closest call, "Woman" (Dwight M. Pratt), is a social-historical survey with a "Dress and Ornaments" section; it can be restored if Parker wants it.
- Other pre-1950 candidates on that paper, left unchanged: Bigg, *The Epistles of St. Peter and St. Jude* (ICC, 1902) and Charles, *Revelation 15–22* (ICC, 1920). Both are commentaries, not reference works.

## Schema changes

- `20261231044728_citation_guidance.sql` — additive columns + CHECK on books and essays
- `20261231044804_library_dec30_isbe_citation_guidance.sql` — DML only

## New components / patterns added

- `citation-guidance-badge.svelte`, `src/lib/library/citation-guidance.ts`

## Open questions surfaced

- There is no form to set citation guidance in the app yet; it is set by migration.
- The paper page's undo for a removed source lasts about 10 seconds, so restoring the 25 later is a database update clearing `deleted_at`.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filenames were renamed to match (`20261231044728`, `20261231044804`).
- 4,407 ISBE articles have no author recorded in PPP.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] Types updated
