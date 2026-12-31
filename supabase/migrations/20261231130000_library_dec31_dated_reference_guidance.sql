-- library_dec31_dated_reference_guidance: label eight dated reference works as historic_only, and correct Metzger's The Text of the New Testament to the 2nd edition Parker owns (decision 389)
-- Parker approved 2026-12-31: "Go ahead and build it out. Don't worry about the note for TDNT ... And update Metzger to the second edition, which is what I own"
-- Requires the citation_guidance columns (migration citation_guidance, decision 387).
-- Idempotent guarded UPDATEs. DML only. No deletes. Kittel's TDNT is deliberately left unlabeled.

-- 1. Metzger, The Text of the New Testament (e6b58063-60a8-48d4-934e-cb9f99b6bf33): correct to the 2nd edition.
--    Was: year 1964, edition NULL, publisher 'Clarendon P.', ISBN 9780195166675 (the 2005 4th edition with Ehrman).
--    2nd edition: Oxford, Clarendon Press, 1968 (first edition 1964); subtitle "Its Transmission, Corruption, and Restoration".
--    ISBN left NULL: two 2nd-edition ISBNs exist (9780198261582 Oxford/Clarendon; 9780195003918 OUP New York), and which printing Parker owns is unknown.
--    publisher_id stays NULL: there is no Clarendon Press row in publishers, matching the other Clarendon Press rows.
UPDATE public.books b
SET edition = '2nd ed.',
	year = 1968,
	original_year = 1964,
	publisher = 'Clarendon Press',
	publisher_location = 'Oxford',
	publisher_id = NULL,
	isbn = NULL
WHERE b.id = 'e6b58063-60a8-48d4-934e-cb9f99b6bf33'
AND b.deleted_at IS NULL
AND b.owned
AND b.year = 1964
AND b.edition IS NULL
AND b.isbn = '9780195166675';

-- 2. Label the eight dated reference works historic_only, each with a one-sentence note.

-- Trench, Synonyms of the New Testament (1854)
UPDATE public.books b
SET citation_guidance = 'historic_only',
	citation_guidance_note = 'Dated: written before the papyri discoveries and using an older word-study method, so cite NIDNTTE or BDAG instead.'
WHERE b.id = '5e6a79c5-3e55-4822-a537-8eca002cf0bf'
AND b.title = 'Synonyms of the New Testament'
AND b.deleted_at IS NULL AND b.owned
AND (b.citation_guidance IS DISTINCT FROM 'historic_only'
	OR b.citation_guidance_note IS DISTINCT FROM 'Dated: written before the papyri discoveries and using an older word-study method, so cite NIDNTTE or BDAG instead.');

-- Girdlestone, Synonyms of the Old Testament (1897)
UPDATE public.books b
SET citation_guidance = 'historic_only',
	citation_guidance_note = 'Dated: a 19th-century word study written before the papyri and Ugaritic discoveries and using an older word-study method, so cite HALAT or BDB instead.'
WHERE b.id = '2563cb27-ece0-4d02-b5b1-f36954c72769'
AND b.title = 'Synonyms of the Old Testament'
AND b.deleted_at IS NULL AND b.owned
AND (b.citation_guidance IS DISTINCT FROM 'historic_only'
	OR b.citation_guidance_note IS DISTINCT FROM 'Dated: a 19th-century word study written before the papyri and Ugaritic discoveries and using an older word-study method, so cite HALAT or BDB instead.');

-- Davidson, The Analytical Hebrew and Chaldee Lexicon (1848)
UPDATE public.books b
SET citation_guidance = 'historic_only',
	citation_guidance_note = 'Dated: an 1848 parsing lexicon superseded for citation by HALAT and BDB.'
WHERE b.id = '5de28a63-75a9-4a0d-998c-3f57afa6c80d'
AND b.title = 'The Analytical Hebrew and Chaldee Lexicon'
AND b.deleted_at IS NULL AND b.owned
AND (b.citation_guidance IS DISTINCT FROM 'historic_only'
	OR b.citation_guidance_note IS DISTINCT FROM 'Dated: an 1848 parsing lexicon superseded for citation by HALAT and BDB.');

-- König, Hebräisches und aramäisches Wörterbuch zum Alten Testament (1910)
UPDATE public.books b
SET citation_guidance = 'historic_only',
	citation_guidance_note = 'Dated: a 1910 lexicon superseded for citation by HALAT and BDB.'
WHERE b.id = '574049ba-e506-4004-8598-293cf24d528e'
AND b.title = 'Hebräisches und aramäisches Wörterbuch zum Alten Testament'
AND b.deleted_at IS NULL AND b.owned
AND (b.citation_guidance IS DISTINCT FROM 'historic_only'
	OR b.citation_guidance_note IS DISTINCT FROM 'Dated: a 1910 lexicon superseded for citation by HALAT and BDB.');

-- Wigram, The Englishman's Greek Concordance of the New Testament (1839)
UPDATE public.books b
SET citation_guidance = 'historic_only',
	citation_guidance_note = 'Dated: keyed to the King James Version and the Textus Receptus, so for citation rely on BDAG or NIDNTTE, which follow the modern critical text.'
WHERE b.id = '7bc3a4c0-a48e-4682-a69b-53007d43fb36'
AND b.title = 'The Englishman''s Greek Concordance of the New Testament'
AND b.deleted_at IS NULL AND b.owned
AND (b.citation_guidance IS DISTINCT FROM 'historic_only'
	OR b.citation_guidance_note IS DISTINCT FROM 'Dated: keyed to the King James Version and the Textus Receptus, so for citation rely on BDAG or NIDNTTE, which follow the modern critical text.');

-- Wigram, The Englishman's Hebrew Concordance of the Old Testament (1843)
UPDATE public.books b
SET citation_guidance = 'historic_only',
	citation_guidance_note = 'Dated: keyed to the King James Version, so cite Even-Shoshan''s A New Concordance of the Old Testament instead.'
WHERE b.id = '4de1bfe3-4fc5-42bb-adb2-271ccef664a1'
AND b.title = 'The Englishman''s Hebrew Concordance of the Old Testament'
AND b.deleted_at IS NULL AND b.owned
AND (b.citation_guidance IS DISTINCT FROM 'historic_only'
	OR b.citation_guidance_note IS DISTINCT FROM 'Dated: keyed to the King James Version, so cite Even-Shoshan''s A New Concordance of the Old Testament instead.');

-- The New Bible Dictionary, ed. J. D. Douglas (1962, 1st ed.)
UPDATE public.books b
SET citation_guidance = 'historic_only',
	citation_guidance_note = 'Dated: the 1962 first edition was heavily revised in later editions, so cite the 1982 second edition instead.'
WHERE b.id = 'ee5415ca-512b-4b57-a670-d2409e50692a'
AND b.title = 'The New Bible Dictionary'
AND b.deleted_at IS NULL AND b.owned
AND (b.citation_guidance IS DISTINCT FROM 'historic_only'
	OR b.citation_guidance_note IS DISTINCT FROM 'Dated: the 1962 first edition was heavily revised in later editions, so cite the 1982 second edition instead.');

-- Metzger, The Text of the New Testament (2nd ed., 1968)
UPDATE public.books b
SET citation_guidance = 'historic_only',
	citation_guidance_note = 'Dated: the second edition (1968) is superseded by the fourth edition revised with Bart D. Ehrman (2005).'
WHERE b.id = 'e6b58063-60a8-48d4-934e-cb9f99b6bf33'
AND b.title = 'The Text of the New Testament'
AND b.deleted_at IS NULL AND b.owned
AND (b.citation_guidance IS DISTINCT FROM 'historic_only'
	OR b.citation_guidance_note IS DISTINCT FROM 'Dated: the second edition (1968) is superseded by the fourth edition revised with Bart D. Ehrman (2005).');
