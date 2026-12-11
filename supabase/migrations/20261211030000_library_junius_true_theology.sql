-- library_junius_true_theology: not-owned add (decision 356)
-- Junius, A Treatise on True Theology, trans. Noe (Reformation Heritage Books, 2014).
-- Parker confirmed in chat; owned = false. Idempotent by natural keys.

INSERT INTO public.people (first_name, middle_name, last_name, aliases, created_by)
SELECT v.first_name, v.middle_name, v.last_name, v.aliases, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Franciscus', NULL, 'Junius', ARRAY['François du Jon', 'Franciscus Junius the Elder']::text[]),
	('David', 'C.', 'Noe', '{}'::text[])
) AS v(first_name, middle_name, last_name, aliases)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
		AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
		AND p.last_name = v.last_name
);

INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location, year, original_year, isbn,
	page_count, genre, work_type, language, reading_status, needs_review, owned,
	title_sort_key, personal_notes, created_by
)
SELECT
	'A Treatise on True Theology', 'With the Life of Franciscus Junius',
	'Reformation Heritage Books', '97a8412b-85e5-4be8-ab62-8fcfb59be7fe'::uuid, 'Grand Rapids, MI',
	2014, 1594, '9781601783417',
	247, 'Systematic Theology', 'monograph', 'english', 'unread', false, false,
	'treatise on true theology',
	'Cited pp. 164–165. Companion: http://www.juniusinstitute.org/companion/junius_de_vera/ — Latin original De vera theologia (Leiden, 1594). Intro by Willem J. van Asselt; foreword by Richard A. Muller.',
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL AND b.title = 'A Treatise on True Theology' AND b.series_id IS NULL
);

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM (VALUES
	('Franciscus', NULL, 'Junius', 'author', 0),
	('David', 'C.', 'Noe', 'translator', 1)
) AS v(first_name, middle_name, last_name, role, sort_order)
JOIN public.books b ON b.title = 'A Treatise on True Theology' AND b.series_id IS NULL AND b.deleted_at IS NULL
JOIN public.people p ON p.deleted_at IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);
