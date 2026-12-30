-- library_dec30_anchor_and_essays: eight books of the Dec 29 fifteen-book batch (decision 382)
-- Parker confirmed 2026-12-30: four Doubleday hardcovers; Christian Education 2024 paperback;
-- add essays; genres; new Apocrypha studies set instead of Septuagint studies. Seven books remain held.
-- Existing series AB and REC. Idempotent by natural keys. DML only.

-- People (existing people are reused by the joins below)
INSERT INTO public.people (first_name, middle_name, last_name, suffix, created_by)
SELECT v.first_name, v.middle_name, v.last_name, v.suffix, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Jonathan', 'A.', 'Goldstein', NULL::text),
	('Terry', 'L.', 'Wilder', NULL),
	('Blake', NULL, 'McKinney', NULL),
	('Freddy', NULL, 'Cardoza', NULL),
	('F.', 'Alan', 'Tomlinson', NULL),
	('Greg', 'A.', 'Couser', NULL),
	('Daniel', 'L.', 'Akin', NULL),
	('George', 'M.', 'Wieland', NULL),
	('B.', 'Paul', 'Wolfe', NULL),
	('Thorvald', 'B.', 'Madsen', 'II'),
	('Chiao Ek', NULL, 'Ho', NULL),
	('Octavio', 'Javier', 'Esqueda', NULL),
	('Kevin', 'E.', 'Lawson', NULL),
	('David', 'P.', 'Setran', NULL),
	('Jonathan', 'H.', 'Kim', NULL),
	('Paul', 'G.', 'Kelly', NULL),
	('William', 'R.', 'Yount', NULL),
	('Megan', 'G.', 'Brown', NULL),
	('Shelly', NULL, 'Cunningham', NULL),
	('Ken', NULL, 'Coley', NULL),
	('Gregory', 'C.', 'Carlson', NULL),
	('James', 'Riley', 'Estep', 'Jr.'),
	('Jason', 'M.', 'Lanker', NULL),
	('Keith', 'R.', 'Krispin', 'Jr.'),
	('James', 'T.', 'Flynn', NULL),
	('Jane', NULL, 'Carr', NULL),
	('Holly', 'Catterton', 'Allen', NULL),
	('Leon', 'M.', 'Blanchette', 'Jr.'),
	('David', NULL, 'Odom', NULL),
	('Chris', NULL, 'Kiesling', NULL),
	('Randall', 'L.', 'Stone', NULL),
	('Mark', 'A.', 'Maddix', NULL),
	('Cheryl', NULL, 'Fawcett', NULL),
	('Jim', NULL, 'Dekker', NULL),
	('Karen', 'Lynn', 'Estep', NULL),
	('John', 'David', 'Trentham', NULL)
) AS v(first_name, middle_name, last_name, suffix)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL
		AND lower(p.last_name) = lower(v.last_name)
		AND COALESCE(p.first_name, '') ILIKE v.first_name
);

-- Series books
-- Doubleday has no publishers registry entry, as on the existing Doubleday Anchor Bible rows.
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
	('Daniel, Esther, and Jeremiah', 'The Additions', 'Doubleday', 'Garden City, NY', 1977, NULL::int, '9780385047029', '44', 'AB', 'Commentary', 'monograph', 'reference'),
	('I Maccabees', 'A New Translation, with Introduction and Commentary', 'Doubleday', 'Garden City, NY', 1976, NULL, '9780385085335', '41', 'AB', 'Commentary', 'monograph', 'reference'),
	('II Maccabees', 'A New Translation with Introduction and Commentary', 'Doubleday', 'Garden City, NY', 1983, NULL, '9780385048644', '41A', 'AB', 'Commentary', 'monograph', 'reference'),
	('The Gospel According to Luke (X–XXIV)', 'Introduction, Translation, and Notes', 'Doubleday', 'Garden City, NY', 1985, NULL, '9780385155427', '28A', 'AB', 'Commentary', 'monograph', 'reference'),
	('James', NULL, 'P&R Publishing', 'Phillipsburg, NJ', 2007, NULL, '9780875527857', NULL, 'REC', 'Commentary', 'monograph', 'reference')
) AS v(title, subtitle, publisher, publisher_location, year, original_year, isbn, volume_number, series_abbr, genre, work_type, reading_status)
JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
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

-- Standalone books
-- Fortress Press has no publishers registry entry; leave that link null.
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
	('Entrusted with the Gospel', 'Paul''s Theology in the Pastoral Epistles', 'B&H Academic', 'Nashville, TN', 2010, NULL::int, '9780805448412', NULL::text, NULL::text, 'Biblical Theology', 'edited_volume', 'unread'),
	('The German Protestant Church Struggle', 'Toward a New History', 'Fortress Press', 'Minneapolis', 2026, NULL, '9798341901971', NULL, NULL, 'Church History', 'monograph', 'unread'),
	('Christian Education', 'A Guide to the Foundations of Ministry', 'Baker Academic', 'Grand Rapids, MI', 2024, 2019, '9781540969712', NULL, NULL, 'Applied Theology', 'edited_volume', 'unread')
) AS v(title, subtitle, publisher, publisher_location, year, original_year, isbn, volume_number, series_abbr, genre, work_type, reading_status)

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

-- Book authors and editors
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM (VALUES
	('Daniel, Esther, and Jeremiah', '9780385047029', 'Carey', 'A.', 'Moore', 'author', 0),
	('I Maccabees', '9780385085335', 'Jonathan', 'A.', 'Goldstein', 'author', 0),
	('II Maccabees', '9780385048644', 'Jonathan', 'A.', 'Goldstein', 'author', 0),
	('The Gospel According to Luke (X–XXIV)', '9780385155427', 'Joseph', 'A.', 'Fitzmyer', 'author', 0),
	('James', '9780875527857', 'Daniel', NULL, 'Doriani', 'author', 0),
	('Entrusted with the Gospel', '9780805448412', 'Andreas', 'J.', 'Köstenberger', 'editor', 0),
	('Entrusted with the Gospel', '9780805448412', 'Terry', 'L.', 'Wilder', 'editor', 1),
	('The German Protestant Church Struggle', '9798341901971', 'Blake', NULL, 'McKinney', 'author', 0),
	('Christian Education', '9781540969712', 'Freddy', NULL, 'Cardoza', 'editor', 0)
) AS v(book_title, isbn, first_name, middle_name, last_name, role, sort_order)
JOIN public.books b ON b.deleted_at IS NULL AND b.isbn = v.isbn AND b.title = v.book_title
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);

-- Book Bible coverage. Apocrypha volumes have no Protestant Bible coverage,
-- matching the existing Anchor Bible Apocrypha volumes.
INSERT INTO public.book_bible_coverage (book_id, bible_book, created_by)
SELECT b.id, v.bible_book, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('The Gospel According to Luke (X–XXIV)', '9780385155427', 'Luke'),
	('James', '9780875527857', 'James')
) AS v(book_title, isbn, bible_book)
JOIN public.books b ON b.deleted_at IS NULL AND b.isbn = v.isbn AND b.title = v.book_title
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_bible_coverage c
	WHERE c.book_id = b.id AND c.bible_book = v.bible_book
);

-- Essays: 12 in Entrusted with the Gospel; introduction and 25 chapters in Christian Education (2024).
-- Unverified pages are null. created_at offsets preserve the order of each volume.
INSERT INTO public.essays (essay_title, parent_book_id, page_start, page_end, created_at, created_by)
SELECT v.essay_title, b.id, v.page_start, v.page_end, now() + v.ord * interval '1 millisecond', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Entrusted with the Gospel', '9780805448412', 'Hermeneutical and Exegetical Challenges in Interpreting the Pastoral Epistles', '1', '27', 0),
	('Entrusted with the Gospel', '9780805448412', 'Pseudonymity, the New Testament, and the Pastoral Epistles', NULL, NULL, 1),
	('Entrusted with the Gospel', '9780805448412', 'The Purpose and Stewardship Theme within the Pastoral Epistles', NULL, NULL, 2),
	('Entrusted with the Gospel', '9780805448412', 'Cohesion and Structure in the Pastoral Epistles', NULL, NULL, 3),
	('Entrusted with the Gospel', '9780805448412', 'The Sovereign Savior of 1 and 2 Timothy and Titus', NULL, NULL, 4),
	('Entrusted with the Gospel', '9780805448412', 'The Mystery of Godliness Is Great: Christology in the Pastoral Epistles', NULL, NULL, 5),
	('Entrusted with the Gospel', '9780805448412', 'The Function of Salvation in the Letters to Timothy and Titus', NULL, NULL, 6),
	('Entrusted with the Gospel', '9780805448412', 'Ecclesiology in the Pastoral Epistles', NULL, NULL, 7),
	('Entrusted with the Gospel', '9780805448412', 'The Sagacious Use of Scripture', NULL, NULL, 8),
	('Entrusted with the Gospel', '9780805448412', 'The Ethics of the Pastoral Epistles', NULL, NULL, 9),
	('Entrusted with the Gospel', '9780805448412', 'Mission in the Pastoral Epistles', NULL, NULL, 10),
	('Entrusted with the Gospel', '9780805448412', 'The Pastoral Epistles in Recent Study', NULL, NULL, 11),
	('Christian Education', '9781540969712', 'Introduction', '1', '3', 0),
	('Christian Education', '9781540969712', 'Biblical-Theological Foundations of Christian Education', '7', '17', 1),
	('Christian Education', '9781540969712', 'Historical Foundations of Christian Education', '18', NULL, 2),
	('Christian Education', '9781540969712', 'Philosophy of Christian Education', '31', NULL, 3),
	('Christian Education', '9781540969712', 'Personal Foundations of Christian Education', '47', NULL, 4),
	('Christian Education', '9781540969712', 'Practical Foundations of Christian Education', '59', NULL, 5),
	('Christian Education', '9781540969712', 'Learning Theory', '75', NULL, 6),
	('Christian Education', '9781540969712', 'Educational Taxonomies, Part 1: Analysis and Design in Teaching and Learning', '91', NULL, 7),
	('Christian Education', '9781540969712', 'Educational Taxonomies, Part 2: Development, Implementation, and Evaluation in Teaching and Learning', '107', NULL, 8),
	('Christian Education', '9781540969712', 'Educational Methodology', '119', NULL, 9),
	('Christian Education', '9781540969712', 'Transformational Teaching', '132', NULL, 10),
	('Christian Education', '9781540969712', 'Organizational Administration', '147', NULL, 11),
	('Christian Education', '9781540969712', 'Discipleship', '161', NULL, 12),
	('Christian Education', '9781540969712', 'Mobilizing Volunteers', '173', NULL, 13),
	('Christian Education', '9781540969712', 'Digital Learning in Christian Education', '186', NULL, 14),
	('Christian Education', '9781540969712', 'Executive Leadership', '198', NULL, 15),
	('Christian Education', '9781540969712', 'Family Ministry', '213', NULL, 16),
	('Christian Education', '9781540969712', 'Ministry with Children', '226', NULL, 17),
	('Christian Education', '9781540969712', 'Ministry with Youth', '239', NULL, 18),
	('Christian Education', '9781540969712', 'Emerging Adult Ministry', '251', NULL, 19),
	('Christian Education', '9781540969712', 'Adult Ministry', '263', NULL, 20),
	('Christian Education', '9781540969712', 'Christian Spiritual Formation', '281', NULL, 21),
	('Christian Education', '9781540969712', 'Ministering in Specialized Settings', '291', NULL, 22),
	('Christian Education', '9781540969712', 'Parachurch Christian Formation', '302', NULL, 23),
	('Christian Education', '9781540969712', 'Christian Schooling', '315', NULL, 24),
	('Christian Education', '9781540969712', 'Christian Higher Education', '327', NULL, 25)
) AS v(book_title, isbn, essay_title, page_start, page_end, ord)
JOIN public.books b ON b.deleted_at IS NULL AND b.isbn = v.isbn AND b.title = v.book_title
WHERE NOT EXISTS (
	SELECT 1 FROM public.essays e
	WHERE e.parent_book_id = b.id AND e.essay_title = v.essay_title AND e.deleted_at IS NULL
);

-- Essay authors
INSERT INTO public.essay_authors (essay_id, person_id, role, sort_order)
SELECT e.id, p.id, 'author', v.sort_order
FROM (VALUES
	('Entrusted with the Gospel', '9780805448412', 'Hermeneutical and Exegetical Challenges in Interpreting the Pastoral Epistles', 'Andreas', 'J.', 'Köstenberger', 0),
	('Entrusted with the Gospel', '9780805448412', 'Pseudonymity, the New Testament, and the Pastoral Epistles', 'Terry', 'L.', 'Wilder', 0),
	('Entrusted with the Gospel', '9780805448412', 'The Purpose and Stewardship Theme within the Pastoral Epistles', 'F.', 'Alan', 'Tomlinson', 0),
	('Entrusted with the Gospel', '9780805448412', 'Cohesion and Structure in the Pastoral Epistles', 'Ray', NULL, 'Van Neste', 0),
	('Entrusted with the Gospel', '9780805448412', 'The Sovereign Savior of 1 and 2 Timothy and Titus', 'Greg', 'A.', 'Couser', 0),
	('Entrusted with the Gospel', '9780805448412', 'The Mystery of Godliness Is Great: Christology in the Pastoral Epistles', 'Daniel', 'L.', 'Akin', 0),
	('Entrusted with the Gospel', '9780805448412', 'The Function of Salvation in the Letters to Timothy and Titus', 'George', 'M.', 'Wieland', 0),
	('Entrusted with the Gospel', '9780805448412', 'Ecclesiology in the Pastoral Epistles', 'Benjamin', 'L.', 'Merkle', 0),
	('Entrusted with the Gospel', '9780805448412', 'The Sagacious Use of Scripture', 'B.', 'Paul', 'Wolfe', 0),
	('Entrusted with the Gospel', '9780805448412', 'The Ethics of the Pastoral Epistles', 'Thorvald', 'B.', 'Madsen', 0),
	('Entrusted with the Gospel', '9780805448412', 'Mission in the Pastoral Epistles', 'Chiao Ek', NULL, 'Ho', 0),
	('Entrusted with the Gospel', '9780805448412', 'The Pastoral Epistles in Recent Study', 'I. Howard', NULL, 'Marshall', 0),
	('Christian Education', '9781540969712', 'Introduction', 'Freddy', NULL, 'Cardoza', 0),
	('Christian Education', '9781540969712', 'Biblical-Theological Foundations of Christian Education', 'Octavio', 'Javier', 'Esqueda', 0),
	('Christian Education', '9781540969712', 'Historical Foundations of Christian Education', 'Kevin', 'E.', 'Lawson', 0),
	('Christian Education', '9781540969712', 'Philosophy of Christian Education', 'David', 'P.', 'Setran', 0),
	('Christian Education', '9781540969712', 'Personal Foundations of Christian Education', 'Jonathan', 'H.', 'Kim', 0),
	('Christian Education', '9781540969712', 'Practical Foundations of Christian Education', 'Paul', 'G.', 'Kelly', 0),
	('Christian Education', '9781540969712', 'Learning Theory', 'William', 'R.', 'Yount', 0),
	('Christian Education', '9781540969712', 'Educational Taxonomies, Part 1: Analysis and Design in Teaching and Learning', 'Megan', 'G.', 'Brown', 0),
	('Christian Education', '9781540969712', 'Educational Taxonomies, Part 1: Analysis and Design in Teaching and Learning', 'Shelly', NULL, 'Cunningham', 1),
	('Christian Education', '9781540969712', 'Educational Taxonomies, Part 2: Development, Implementation, and Evaluation in Teaching and Learning', 'Megan', 'G.', 'Brown', 0),
	('Christian Education', '9781540969712', 'Educational Taxonomies, Part 2: Development, Implementation, and Evaluation in Teaching and Learning', 'Shelly', NULL, 'Cunningham', 1),
	('Christian Education', '9781540969712', 'Educational Methodology', 'Ken', NULL, 'Coley', 0),
	('Christian Education', '9781540969712', 'Transformational Teaching', 'Gregory', 'C.', 'Carlson', 0),
	('Christian Education', '9781540969712', 'Organizational Administration', 'James', 'Riley', 'Estep', 0),
	('Christian Education', '9781540969712', 'Discipleship', 'Jason', 'M.', 'Lanker', 0),
	('Christian Education', '9781540969712', 'Mobilizing Volunteers', 'Keith', 'R.', 'Krispin', 0),
	('Christian Education', '9781540969712', 'Digital Learning in Christian Education', 'James', 'T.', 'Flynn', 0),
	('Christian Education', '9781540969712', 'Executive Leadership', 'Jane', NULL, 'Carr', 0),
	('Christian Education', '9781540969712', 'Family Ministry', 'Holly', 'Catterton', 'Allen', 0),
	('Christian Education', '9781540969712', 'Ministry with Children', 'Leon', 'M.', 'Blanchette', 0),
	('Christian Education', '9781540969712', 'Ministry with Youth', 'David', NULL, 'Odom', 0),
	('Christian Education', '9781540969712', 'Emerging Adult Ministry', 'Chris', NULL, 'Kiesling', 0),
	('Christian Education', '9781540969712', 'Adult Ministry', 'Randall', 'L.', 'Stone', 0),
	('Christian Education', '9781540969712', 'Christian Spiritual Formation', 'Mark', 'A.', 'Maddix', 0),
	('Christian Education', '9781540969712', 'Ministering in Specialized Settings', 'Cheryl', NULL, 'Fawcett', 0),
	('Christian Education', '9781540969712', 'Parachurch Christian Formation', 'Jim', NULL, 'Dekker', 0),
	('Christian Education', '9781540969712', 'Christian Schooling', 'Karen', 'Lynn', 'Estep', 0),
	('Christian Education', '9781540969712', 'Christian Higher Education', 'John', 'David', 'Trentham', 0)
) AS v(book_title, isbn, essay_title, first_name, middle_name, last_name, sort_order)
JOIN public.books b ON b.deleted_at IS NULL AND b.isbn = v.isbn AND b.title = v.book_title
JOIN public.essays e ON e.parent_book_id = b.id AND e.essay_title = v.essay_title AND e.deleted_at IS NULL
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.essay_authors ea
	WHERE ea.essay_id = e.id AND ea.person_id = p.id
);

-- Study set: Apocrypha studies.
-- Parker changed Q10 on 2026-12-30: create a separate set; leave Septuagint studies unchanged.
-- Modelled on Septuagint studies (same kind, section, manual rules and ownership), placed after it.
-- resource_sets has no description column.
INSERT INTO public.resource_sets (name, slug, kind, rules, default_for, sort_order, section_id, created_by)
SELECT 'Apocrypha studies', 'apocrypha-studies', model.kind, '[]'::jsonb, '{}'::text[],
	COALESCE((SELECT max(x.sort_order) + 1 FROM public.resource_sets x
		WHERE x.section_id = model.section_id AND x.deleted_at IS NULL), 0),
	model.section_id, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM public.resource_sets model
WHERE model.slug = 'septuagint-studies' AND model.deleted_at IS NULL
	AND NOT EXISTS (
		SELECT 1 FROM public.resource_sets rs
		WHERE rs.deleted_at IS NULL
			AND (rs.slug = 'apocrypha-studies' OR rs.name ~* '(apocrypha|deuterocanon)')
	);

INSERT INTO public.resource_set_members (set_id, book_id, kind, bibliographical, created_by)
SELECT rs.id, b.id, 'include', true, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Daniel, Esther, and Jeremiah', 'AB', '9780385047029'),
	('I Maccabees', 'AB', '9780385085335'),
	('II Maccabees', 'AB', '9780385048644'),
	('I and II Esdras', 'AB', NULL),
	('Judith', 'AB', '9780385144247'),
	('The Wisdom of Ben Sira', 'AB', NULL),
	('Introducing the Apocrypha', NULL, NULL),
	('The Apocrypha', NULL, NULL),
	('The Oxford Annotated Apocrypha', NULL, NULL)
) AS v(title, series_abbr, isbn)
LEFT JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b ON b.title = v.title
	AND b.series_id IS NOT DISTINCT FROM s.id
	AND (v.isbn IS NULL OR b.isbn = v.isbn)
	AND b.deleted_at IS NULL AND b.owned
	AND b.created_by = 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
JOIN public.resource_sets rs ON rs.slug = 'apocrypha-studies' AND rs.deleted_at IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.resource_set_members m
	WHERE m.set_id = rs.id AND m.book_id = b.id AND m.deleted_at IS NULL
);
