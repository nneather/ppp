-- library_isbn_picks_herbert_herodotus (2026-12-03)
-- Owner confirmed paperback / star-pick ISBNs for Fahrenheit 451, the Barnes
-- & Noble Classics paperbacks, and four Penguin Classics volumes; added
-- George Herbert, The Complete Poetry; corrected Heredotus -> Herodotus.
-- Lysistrata and Other Plays unchanged (only Aristophanes volume on the shelf).
-- Idempotent, guarded on old values. DML only.

-- Fahrenheit 451: 2013 Simon & Schuster paperback.
UPDATE public.books SET
	isbn = '9781451673319',
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = '4509b9f3-5f3c-4adc-a1b3-66457cd74506'::uuid
	AND deleted_at IS NULL
	AND title = 'Fahrenheit 451'
	AND isbn IS DISTINCT FROM '9781451673319';

-- The Idiot: convert the Washington Square Press 1916 row (the more plausible
-- leftover reprint) to the B&N Classics paperback. Leave the AST 1969 row
-- untouched. Constance Garnett is the series translator.
UPDATE public.books SET
	publisher = 'Barnes & Noble Classics',
	publisher_id = NULL,
	publisher_location = 'New York',
	series_id = 'f0ca1038-a689-4d35-848e-b7962a3cc1ab'::uuid,
	year = 2004,
	original_year = COALESCE(original_year, 1869),
	isbn = '9781593080587',
	updated_at = now()
WHERE id = '7bf7d04b-b250-477a-a571-b12a78ece681'::uuid
	AND deleted_at IS NULL
	AND title = 'The Idiot'
	AND publisher = 'Washington Square Press'
	AND (isbn IS DISTINCT FROM '9781593080587' OR year IS DISTINCT FROM 2004);

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT '7bf7d04b-b250-477a-a571-b12a78ece681'::uuid,
	'0b5df4f9-0f2e-45ec-9e6b-5443601c48f1'::uuid,
	'translator',
	2
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = '7bf7d04b-b250-477a-a571-b12a78ece681'::uuid
		AND ba.person_id = '0b5df4f9-0f2e-45ec-9e6b-5443601c48f1'::uuid
		AND ba.role = 'translator'
);

-- B&N Classics paperbacks: star-pick ISBNs and matching years. Translators
-- already set except Republic and The Histories (left unset, pending the owner).
UPDATE public.books SET
	isbn = '9781593080518',
	year = 2003,
	updated_at = now()
WHERE id = 'f7260424-904a-467b-bcc7-7595c946ad42'::uuid
	AND deleted_at IS NULL
	AND title = 'The Inferno'
	AND (isbn IS DISTINCT FROM '9781593080518' OR year IS DISTINCT FROM 2003);

UPDATE public.books SET
	isbn = '9781593082192',
	year = 2005,
	updated_at = now()
WHERE id = '70ca6f66-b571-41ea-b80a-75721c71dde2'::uuid
	AND deleted_at IS NULL
	AND title = 'The Purgatorio'
	AND (isbn IS DISTINCT FROM '9781593082192' OR year IS DISTINCT FROM 2005);

UPDATE public.books SET
	isbn = '9781593080167',
	year = 2003,
	updated_at = now()
WHERE id = '9f9e1bc5-c479-4928-9702-dbe27fef767a'::uuid
	AND deleted_at IS NULL
	AND title = 'The Art of War'
	AND (isbn IS DISTINCT FROM '9781593080167' OR year IS DISTINCT FROM 2003);

UPDATE public.books SET
	isbn = '9781593080457',
	year = 2004,
	original_year = COALESCE(original_year, 1880),
	updated_at = now()
WHERE id = 'f1319f5b-bc63-4e6d-b735-acc316e2a2f9'::uuid
	AND deleted_at IS NULL
	AND title = 'The Brothers Karamazov'
	AND (isbn IS DISTINCT FROM '9781593080457' OR year IS DISTINCT FROM 2004);

UPDATE public.books SET
	isbn = '9781593080600',
	year = 2003,
	original_year = COALESCE(original_year, 1532),
	updated_at = now()
WHERE id = '9bd85321-c646-4b4b-a25c-2b44d747aa9d'::uuid
	AND deleted_at IS NULL
	AND title = 'The Prince and Other Writings'
	AND (isbn IS DISTINCT FROM '9781593080600' OR year IS DISTINCT FROM 2003);

UPDATE public.books SET
	isbn = '9781593082444',
	year = 2005,
	original_year = COALESCE(original_year, 1516),
	updated_at = now()
WHERE id = 'bd09ff6d-b1db-4479-8cd5-779a885fbbc7'::uuid
	AND deleted_at IS NULL
	AND title = 'Utopia'
	AND (isbn IS DISTINCT FROM '9781593082444' OR year IS DISTINCT FROM 2005);

UPDATE public.books SET
	isbn = '9781593080259',
	year = 2003,
	original_year = COALESCE(original_year, 1890),
	updated_at = now()
WHERE id = '9308d4cf-fb32-4755-a8a1-1b2c28412b8f'::uuid
	AND deleted_at IS NULL
	AND title = 'The Picture of Dorian Gray'
	AND (isbn IS DISTINCT FROM '9781593080259' OR year IS DISTINCT FROM 2003);

UPDATE public.books SET
	isbn = '9781593080389',
	year = 2003,
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = '67b1486c-386b-48c6-9344-3dc9d3722b33'::uuid
	AND deleted_at IS NULL
	AND title = 'Uncle Tom''s Cabin'
	AND (isbn IS DISTINCT FROM '9781593080389' OR year IS DISTINCT FROM 2003);

UPDATE public.books SET
	isbn = '9781593080419',
	year = 2005,
	original_year = COALESCE(original_year, 1845),
	updated_at = now()
WHERE id = '1b34dd0e-8b81-47e3-abe1-b3a2e2360b82'::uuid
	AND deleted_at IS NULL
	AND title = 'Narrative of the Life of Frederick Douglass, an American Slave'
	AND (isbn IS DISTINCT FROM '9781593080419' OR year IS DISTINCT FROM 2005);

UPDATE public.books SET
	isbn = '9781593080952',
	year = 2004,
	original_year = COALESCE(original_year, 1667),
	updated_at = now()
WHERE id = '7115e028-8936-4840-8162-de7731836cd7'::uuid
	AND deleted_at IS NULL
	AND title = 'Paradise Lost'
	AND (isbn IS DISTINCT FROM '9781593080952' OR year IS DISTINCT FROM 2004);

UPDATE public.books SET
	isbn = '9781593080976',
	year = 2005,
	updated_at = now()
WHERE id = '9a2828fe-8f3e-4ff2-9963-073b2eedec55'::uuid
	AND deleted_at IS NULL
	AND title = 'Republic'
	AND (isbn IS DISTINCT FROM '9781593080976' OR year IS DISTINCT FROM 2005);

UPDATE public.books SET
	isbn = '9781593081027',
	year = 2005,
	updated_at = now()
WHERE id = '51cc3a04-a11c-4028-b971-f48d172af159'::uuid
	AND deleted_at IS NULL
	AND title = 'The Histories'
	AND (isbn IS DISTINCT FROM '9781593081027' OR year IS DISTINCT FROM 2005);

-- Penguin Classics star picks authorized by the owner.
UPDATE public.books SET
	isbn = '9780141439518',
	year = 2003,
	original_year = COALESCE(original_year, 1813),
	updated_at = now()
WHERE id = '47b610ca-d9fc-4c8f-90d4-4a1d9f1a46f7'::uuid
	AND deleted_at IS NULL
	AND title = 'Pride and Prejudice'
	AND (isbn IS DISTINCT FROM '9780141439518' OR year IS DISTINCT FROM 2003);

UPDATE public.books SET
	isbn = '9780141439600',
	year = 2003,
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = '52b6d73a-db0c-44e7-83dd-16c05a9a4da9'::uuid
	AND deleted_at IS NULL
	AND title = 'A Tale of Two Cities'
	AND (isbn IS DISTINCT FROM '9780141439600' OR year IS DISTINCT FROM 2003);

UPDATE public.books SET
	isbn = '9780141182551',
	year = 2000,
	original_year = COALESCE(original_year, 1953),
	updated_at = now()
WHERE id = 'a212c97f-54f8-44b5-b69b-791d8550966a'::uuid
	AND deleted_at IS NULL
	AND title = 'The Crucible'
	AND (isbn IS DISTINCT FROM '9780141182551' OR year IS DISTINCT FROM 2000);

UPDATE public.books SET
	isbn = '9780141182742',
	year = 2000,
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = '1993daa1-7a20-4ad4-a167-cd1d6f7f5d25'::uuid
	AND deleted_at IS NULL
	AND title = 'Death of a Salesman'
	AND (isbn IS DISTINCT FROM '9780141182742' OR year IS DISTINCT FROM 2000);

-- Heredotus typo: no correctly spelled person exists, so rename in place.
UPDATE public.people SET
	last_name = 'Herodotus',
	updated_at = now()
WHERE id = 'b897f3a5-6f8b-4e0b-ad08-aaca9df8af2c'::uuid
	AND deleted_at IS NULL
	AND merged_into_id IS NULL
	AND last_name = 'Heredotus';

-- George Herbert: The Complete Poetry (Penguin Classics, 2015).
-- Official ISBN is 9780141392042 (checksum valid). 9780141392479 is a
-- different Penguin volume (Herbert: Poems, 2004), so it is not used.
-- John Drury is the editor; Victoria Moul translated the Latin verse
-- (some listings also credit her as co-editor).
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.first_name, v.middle_name, v.last_name, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('George', NULL::text, 'Herbert'),
	('John', NULL::text, 'Drury'),
	('Victoria', NULL::text, 'Moul')
) AS v(first_name, middle_name, last_name)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND p.first_name = v.first_name
		AND p.middle_name IS NOT DISTINCT FROM v.middle_name
		AND p.last_name = v.last_name
);

INSERT INTO public.books (
	title, publisher, publisher_location, year, original_year, isbn,
	genre, work_type, language, reading_status, owned, needs_review,
	series_id, created_by
)
SELECT
	'The Complete Poetry',
	'Penguin Classics',
	NULL,
	2015,
	1633,
	'9780141392042',
	'Poetry',
	'monograph',
	'english',
	'unread',
	true,
	false,
	'6f57c067-2a65-48d9-82c4-2c5fee6aaa76'::uuid,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND (
			(b.title = 'The Complete Poetry' AND b.publisher = 'Penguin Classics' AND b.year = 2015)
			OR b.isbn = '9780141392042'
		)
);

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM public.books b
JOIN (VALUES
	('George', NULL::text, 'Herbert', 'author', 1),
	('John', NULL::text, 'Drury', 'editor', 2),
	('Victoria', NULL::text, 'Moul', 'translator', 3)
) AS v(first_name, middle_name, last_name, role, sort_order) ON TRUE
JOIN public.people p
	ON p.deleted_at IS NULL
	AND p.first_name = v.first_name
	AND p.middle_name IS NOT DISTINCT FROM v.middle_name
	AND p.last_name = v.last_name
WHERE b.deleted_at IS NULL
	AND b.title = 'The Complete Poetry'
	AND b.publisher = 'Penguin Classics'
	AND b.year = 2015
	AND NOT EXISTS (
		SELECT 1 FROM public.book_authors ba
		WHERE ba.book_id = b.id AND ba.person_id = p.id AND ba.role = v.role
	);
