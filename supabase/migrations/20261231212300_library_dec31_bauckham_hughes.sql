-- library_dec31_bauckham_hughes: Bauckham Revelation and Hughes Hebrews (decision 415)
-- Two of the books held from the Dec 29 fifteen-book batch. Four other books remain held.
-- Idempotent by natural keys. DML only.

-- Series
INSERT INTO public.series (name, abbreviation, include_in_citation, created_by)
SELECT v.name, v.abbreviation, v.include_in_citation, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('New Testament Theology', 'NTT', false)
) AS v(name, abbreviation, include_in_citation)
WHERE NOT EXISTS (
	SELECT 1 FROM public.series s
	WHERE s.deleted_at IS NULL
		AND (s.abbreviation = v.abbreviation OR s.name = v.name)
);

-- People. Richard Bauckham already exists and is reused below.
-- Philip Edgcumbe Hughes also exists (Evangelical Dictionary of Theology articles) and is reused.
-- Match the middle name too, so this person stays separate from Philip Hughes
-- (A Popular History of the Reformation).
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.first_name, v.middle_name, v.last_name, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Philip', 'Edgcumbe', 'Hughes')
) AS v(first_name, middle_name, last_name)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL
		AND lower(p.first_name) = lower(v.first_name)
		AND lower(COALESCE(p.middle_name, '')) = lower(v.middle_name)
		AND lower(p.last_name) = lower(v.last_name)
);

-- Series book: Bauckham, 1993 paperback
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location, year, original_year, isbn,
	volume_number, series_id, genre, work_type, language,
	reading_status, owned, needs_review, created_by
)
SELECT
	v.title, v.subtitle, v.publisher, pub.id, v.publisher_location, v.year, v.original_year, v.isbn,
	v.volume_number, s.id, v.genre, v.work_type, 'english',
	v.reading_status, true, false, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('The Theology of the Book of Revelation', NULL::text, 'Cambridge University Press', 'Cambridge', 1993, NULL::int, '9780521356916', NULL::text, 'NTT', 'New Testament Theology', 'Biblical Theology', 'monograph', 'unread')
) AS v(title, subtitle, publisher, publisher_location, year, original_year, isbn, volume_number, series_abbr, series_name, genre, work_type, reading_status)
JOIN public.series s ON s.abbreviation = v.series_abbr AND s.name = v.series_name AND s.deleted_at IS NULL
LEFT JOIN LATERAL (
	SELECT p.id FROM public.publishers p
	WHERE p.canonical_name = v.publisher AND p.deleted_at IS NULL AND p.merged_into_id IS NULL
	ORDER BY p.created_at LIMIT 1
) pub ON true
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND (
			b.isbn = v.isbn
			OR (b.title = v.title AND b.series_id IS NOT DISTINCT FROM s.id)
		)
);

-- Standalone book: Hughes, 2019 paperback reissue (orig. 1977)
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location, year, original_year, isbn,
	volume_number, series_id, genre, work_type, language,
	reading_status, owned, needs_review, created_by
)
SELECT
	v.title, v.subtitle, v.publisher, pub.id, v.publisher_location, v.year, v.original_year, v.isbn,
	v.volume_number, NULL::uuid, v.genre, v.work_type, 'english',
	v.reading_status, true, false, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('A Commentary on the Epistle to the Hebrews', NULL::text, 'Eerdmans', 'Grand Rapids, MI', 2019, 1977, '9780802877314', NULL::text, 'Commentary', 'monograph', 'reference')
) AS v(title, subtitle, publisher, publisher_location, year, original_year, isbn, volume_number, genre, work_type, reading_status)
LEFT JOIN LATERAL (
	SELECT p.id FROM public.publishers p
	WHERE p.canonical_name = v.publisher AND p.deleted_at IS NULL AND p.merged_into_id IS NULL
	ORDER BY p.created_at LIMIT 1
) pub ON true
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND (
			b.isbn = v.isbn
			OR (b.title = v.title AND b.series_id IS NOT DISTINCT FROM NULL::uuid)
		)
);

-- Book authors
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'author', 0
FROM (VALUES
	('The Theology of the Book of Revelation', '9780521356916', 'Richard', NULL::text, 'Bauckham'),
	('A Commentary on the Epistle to the Hebrews', '9780802877314', 'Philip', 'Edgcumbe', 'Hughes')
) AS v(book_title, isbn, first_name, middle_name, last_name)
JOIN public.books b ON b.deleted_at IS NULL AND b.isbn = v.isbn AND b.title = v.book_title
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);

-- Book Bible coverage. Hughes joins Commentaries: Hebrews through coverage; no manual set member.
INSERT INTO public.book_bible_coverage (book_id, bible_book, created_by)
SELECT b.id, v.bible_book, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('A Commentary on the Epistle to the Hebrews', '9780802877314', 'Hebrews')
) AS v(book_title, isbn, bible_book)
JOIN public.books b ON b.deleted_at IS NULL AND b.isbn = v.isbn AND b.title = v.book_title
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_bible_coverage c
	WHERE c.book_id = b.id AND c.bible_book = v.bible_book
);
