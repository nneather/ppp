-- library_dec30_totc_paperbacks: five original US TOTC paperbacks (research + owner confirm, decision 381)
-- Parker confirmed 2026-12-30: all US; Ezekiel vol. 20; Haggai, Zechariah, Malachi vol. 24.
-- Existing series TOTC. Essays follow WBC Song of Songs and Lamentations.
-- Idempotent by natural keys. DML only.

-- Series: use existing TOTC.

-- People
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.first_name, v.middle_name, v.last_name, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Joyce', 'G.', 'Baldwin'),
	('John', 'B.', 'Taylor')
) AS v(first_name, middle_name, last_name)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL
		AND (
			(
				COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
				AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
				AND p.last_name = v.last_name
			)
			OR (
				p.last_name ILIKE v.last_name
				AND (
					(v.last_name = 'Baldwin' AND COALESCE(p.first_name, '') ~* '^(Joyce|J\.?)$')
					OR (v.last_name = 'Taylor' AND COALESCE(p.first_name, '') ~* '^(John|J\. ?B\.?)$')
				)
			)
		)
);

-- Series books
INSERT INTO public.books (
	title, publisher, publisher_id, publisher_location, year, original_year, isbn,
	volume_number, series_id, genre, work_type, language,
	reading_status, owned, needs_review, created_by
)
SELECT
	v.title, pub.canonical_name, pub.id, 'Downers Grove, IL', v.year, v.original_year, v.isbn,
	v.volume_number, s.id, 'Commentary', 'monograph', 'english',
	'reference', true, false, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Esther', 1984, NULL::int, '9780877842620', '12'),
	('Ezekiel', 1981, 1969, '9780877842729', '20'),
	('Haggai, Zechariah, Malachi', 1981, 1972, '9780877842767', '24'),
	('Nahum, Habakkuk, Zephaniah', 1988, NULL::int, '9780877842491', '23b'),
	('Obadiah, Jonah, Micah', 1988, NULL::int, '9780877842750', '23a')
) AS v(title, year, original_year, isbn, volume_number)
JOIN public.series s ON s.abbreviation = 'TOTC' AND s.deleted_at IS NULL
JOIN public.publishers pub ON pub.canonical_name = 'IVP' AND pub.deleted_at IS NULL AND pub.merged_into_id IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND (
			(b.series_id = s.id AND b.title = v.title)
			OR b.isbn = v.isbn
		)
);

-- Book authors
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'author', v.sort_order
FROM (VALUES
	('Esther', '9780877842620', 'Joyce', 'G.', 'Baldwin', 0),
	('Ezekiel', '9780877842729', 'John', 'B.', 'Taylor', 0),
	('Haggai, Zechariah, Malachi', '9780877842767', 'Joyce', 'G.', 'Baldwin', 0),
	('Nahum, Habakkuk, Zephaniah', '9780877842491', 'David', 'W.', 'Baker', 0),
	('Obadiah, Jonah, Micah', '9780877842750', 'T. Desmond', NULL, 'Alexander', 0),
	('Obadiah, Jonah, Micah', '9780877842750', 'David', 'W.', 'Baker', 1),
	('Obadiah, Jonah, Micah', '9780877842750', 'Bruce', 'K.', 'Waltke', 2)
) AS v(title, isbn, first_name, middle_name, last_name, sort_order)
JOIN public.series s ON s.abbreviation = 'TOTC' AND s.deleted_at IS NULL
JOIN public.books b ON b.series_id = s.id AND b.deleted_at IS NULL
	AND b.title = v.title AND b.isbn = v.isbn
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);

-- Book Bible coverage
INSERT INTO public.book_bible_coverage (book_id, bible_book, created_by)
SELECT b.id, v.bible_book, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Esther', '9780877842620', 'Esther'),
	('Ezekiel', '9780877842729', 'Ezekiel'),
	('Haggai, Zechariah, Malachi', '9780877842767', 'Haggai'),
	('Haggai, Zechariah, Malachi', '9780877842767', 'Zechariah'),
	('Haggai, Zechariah, Malachi', '9780877842767', 'Malachi'),
	('Nahum, Habakkuk, Zephaniah', '9780877842491', 'Nahum'),
	('Nahum, Habakkuk, Zephaniah', '9780877842491', 'Habakkuk'),
	('Nahum, Habakkuk, Zephaniah', '9780877842491', 'Zephaniah'),
	('Obadiah, Jonah, Micah', '9780877842750', 'Obadiah'),
	('Obadiah, Jonah, Micah', '9780877842750', 'Jonah'),
	('Obadiah, Jonah, Micah', '9780877842750', 'Micah')
) AS v(title, isbn, bible_book)
JOIN public.series s ON s.abbreviation = 'TOTC' AND s.deleted_at IS NULL
JOIN public.books b ON b.series_id = s.id AND b.deleted_at IS NULL
	AND b.title = v.title AND b.isbn = v.isbn
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_bible_coverage c
	WHERE c.book_id = b.id AND c.bible_book = v.bible_book
);

-- Essays: Obadiah, Jonah, Micah. Page ranges unverified, so left null.
-- created_at is offset by a millisecond so essays display in the order of the volume.
INSERT INTO public.essays (essay_title, parent_book_id, page_start, page_end, created_at, created_by)
SELECT v.essay_title, b.id, NULL, NULL, now() + v.ord * interval '1 millisecond', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Obadiah, Jonah, Micah', '9780877842750', 'Obadiah', 0),
	('Obadiah, Jonah, Micah', '9780877842750', 'Jonah', 1),
	('Obadiah, Jonah, Micah', '9780877842750', 'Micah', 2)
) AS v(title, isbn, essay_title, ord)
JOIN public.series s ON s.abbreviation = 'TOTC' AND s.deleted_at IS NULL
JOIN public.books b ON b.series_id = s.id AND b.deleted_at IS NULL
	AND b.title = v.title AND b.isbn = v.isbn
WHERE NOT EXISTS (
	SELECT 1 FROM public.essays e
	WHERE e.parent_book_id = b.id AND e.essay_title = v.essay_title AND e.deleted_at IS NULL
);

-- Essay authors
INSERT INTO public.essay_authors (essay_id, person_id, role, sort_order)
SELECT e.id, p.id, 'author', 0
FROM (VALUES
	('Obadiah, Jonah, Micah', '9780877842750', 'Obadiah', 'David', 'W.', 'Baker'),
	('Obadiah, Jonah, Micah', '9780877842750', 'Jonah', 'T. Desmond', NULL, 'Alexander'),
	('Obadiah, Jonah, Micah', '9780877842750', 'Micah', 'Bruce', 'K.', 'Waltke')
) AS v(title, isbn, essay_title, first_name, middle_name, last_name)
JOIN public.series s ON s.abbreviation = 'TOTC' AND s.deleted_at IS NULL
JOIN public.books b ON b.series_id = s.id AND b.deleted_at IS NULL
	AND b.title = v.title AND b.isbn = v.isbn
JOIN public.essays e ON e.parent_book_id = b.id AND e.essay_title = v.essay_title AND e.deleted_at IS NULL
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.essay_authors ea
	WHERE ea.essay_id = e.id AND ea.person_id = p.id
);

-- Essay Bible coverage
INSERT INTO public.book_bible_coverage (essay_id, bible_book, created_by)
SELECT e.id, v.essay_title, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Obadiah, Jonah, Micah', '9780877842750', 'Obadiah'),
	('Obadiah, Jonah, Micah', '9780877842750', 'Jonah'),
	('Obadiah, Jonah, Micah', '9780877842750', 'Micah')
) AS v(title, isbn, essay_title)
JOIN public.series s ON s.abbreviation = 'TOTC' AND s.deleted_at IS NULL
JOIN public.books b ON b.series_id = s.id AND b.deleted_at IS NULL
	AND b.title = v.title AND b.isbn = v.isbn
JOIN public.essays e ON e.parent_book_id = b.id AND e.essay_title = v.essay_title AND e.deleted_at IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_bible_coverage c
	WHERE c.essay_id = e.id AND c.bible_book = v.essay_title
);
