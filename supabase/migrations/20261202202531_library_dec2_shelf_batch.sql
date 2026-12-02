-- library_dec2_shelf_batch: ten books. Peterson & Lucas All for Jesus (22 essays),
-- Kruger Christianity at the Crossroads, Earley Habits of the Household and The
-- Common Rule (expanded), Bingham A Heart Aflame for God, Kapic You're Only Human,
-- Wallace Infinite Jest (Back Bay 30th anniversary), Beck Two Views on Women in
-- Ministry (revised, 4 essays, new Counterpoints series), Stott Evangelical Truth,
-- Houghton Textual Commentary (UBS6 companion).
-- Owner confirm 2026-12-02 (1a / 2 30th anniversary / 3a / 4a / 5b / 6b / 7a).
-- Idempotent by natural keys. Hosted push only. DML-only.
--
-- Essay titles for All for Jesus come from the catalog contents note (MARC 505,
-- OCLC 70247271), leading articles restored. Pages are blank except Collins
-- (333-359, Covenant Seminary citation guide). Two Views essay pages left blank
-- on purpose. Houghton is Greek Language Tools, so NT language tools picks it
-- up by rule and needs no set member row.

-- ---------------------------------------------------------------------------
-- Series. Counterpoints has no SBL abbreviation; full word, Hermeneia style.
-- ---------------------------------------------------------------------------
INSERT INTO public.series (name, abbreviation, created_by)
SELECT 'Counterpoints', 'Counterpoints', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (
	SELECT 1 FROM public.series s
	WHERE s.deleted_at IS NULL AND s.abbreviation = 'Counterpoints'
);

-- ---------------------------------------------------------------------------
-- New people. Reused as-is: Sean Michael Lucas, Kelly M. Kapic, John Stott,
-- Craig L. Blomberg, Craig Keener, Thomas R. Schreiner, Bryan Chapell,
-- David W. Chapman, Hans F. Bayer, Zack Eswine (byline Zachary W.),
-- Michael D. Williams, Donald Guthrie, Richard Winter, Jerram Barrs,
-- C. John Collins, Jay Sklar.
-- ---------------------------------------------------------------------------
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.first_name, v.middle_name, v.last_name, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Robert', 'A.', 'Peterson'),
	('Michael', 'J.', 'Kruger'),
	('Justin', 'Whitmel', 'Earley'),
	('Matthew', 'C.', 'Bingham'),
	('David', 'Foster', 'Wallace'),
	('James', 'R.', 'Beck'),
	('Linda', 'L.', 'Belleville'),
	('H. A. G.', NULL::text, 'Houghton'),
	('David', 'B.', 'Calhoun'),
	('Robert', 'I.', 'Vasholz'),
	('Mark', 'L.', 'Dalbey'),
	('David', 'Clyde', 'Jones'),
	('Daniel', 'W.', 'Zink'),
	('J.', 'Nelson', 'Jennings'),
	('Robert', 'W.', 'Burns'),
	('Philip', 'D.', 'Douglass'),
	('Greg', NULL::text, 'Perry')
) AS v(first_name, middle_name, last_name)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
		AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
		AND p.last_name = v.last_name
);

-- ---------------------------------------------------------------------------
-- Books. Two Views is the one series volume; the rest are standalone.
-- ---------------------------------------------------------------------------
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location,
	year, original_year, edition, isbn, series_id,
	genre, work_type, language, reading_status, needs_review, created_by
)
SELECT
	v.title, v.subtitle, v.publisher, pub.id, v.publisher_location,
	v.year, v.original_year, v.edition, v.isbn, s.id,
	v.genre, v.work_type, 'english', v.reading_status, false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('All for Jesus', 'A Celebration of the 50th Anniversary of Covenant Theological Seminary',
		'Mentor', 'Fearn', 2006, NULL::int, NULL::text, '9781845501396', NULL::text,
		'Theology', 'edited_volume', 'unread'),
	('Christianity at the Crossroads', 'How the Second Century Shaped the Future of the Church',
		'IVP Academic', 'Downers Grove, IL', 2018, NULL::int, NULL::text, '9780830852031', NULL::text,
		'Church History', 'monograph', 'unread'),
	('Habits of the Household', 'Practicing the Story of God in Everyday Family Rhythms',
		'Zondervan', 'Grand Rapids, MI', 2021, NULL::int, NULL::text, '9780310362937', NULL::text,
		'Christian Living', 'monograph', 'unread'),
	('The Common Rule', 'Habits of Purpose for an Age of Distraction',
		'IVP', 'Downers Grove, IL', 2023, 2019, 'Expanded', '9781514006924', NULL::text,
		'Christian Living', 'monograph', 'unread'),
	('A Heart Aflame for God', 'A Reformed Approach to Spiritual Formation',
		'Crossway', 'Wheaton, IL', 2025, NULL::int, NULL::text, '9781433592621', NULL::text,
		'Christian Living', 'monograph', 'unread'),
	('You''re Only Human', 'How Your Limits Reflect God''s Design and Why That''s Good News',
		'Brazos Press', 'Grand Rapids, MI', 2025, 2022, NULL::text, '9781587437038', NULL::text,
		'Christian Living', 'monograph', 'unread'),
	('Infinite Jest', NULL::text,
		'Back Bay Books', 'New York, NY', 2026, 1996, '30th anniversary', '9780316602921', NULL::text,
		'Literature', 'monograph', 'unread'),
	('Two Views on Women in Ministry', NULL::text,
		'Zondervan', 'Grand Rapids, MI', 2005, NULL::int, 'Revised', '9780310254379', 'Counterpoints',
		'Biblical Theology', 'edited_volume', 'unread'),
	('Evangelical Truth', 'A Personal Plea for Unity, Integrity and Faithfulness',
		'IVP', 'Downers Grove, IL', 1999, NULL::int, NULL::text, '9780830822225', NULL::text,
		'Theology', 'monograph', 'unread'),
	('A Textual Commentary on the Greek New Testament',
		'A Companion to the Sixth Edition of the United Bible Societies'' Greek New Testament',
		'Deutsche Bibelgesellschaft', 'Stuttgart', 2025, NULL::int, NULL::text, '9783438053312', NULL::text,
		'Greek Language Tools', 'monograph', 'reference')
) AS v(
	title, subtitle, publisher, publisher_location,
	year, original_year, edition, isbn, series_abbr,
	genre, work_type, reading_status
)
LEFT JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
LEFT JOIN public.publishers pub
	ON pub.canonical_name = v.publisher AND pub.deleted_at IS NULL
WHERE (v.series_abbr IS NULL OR s.id IS NOT NULL)
	AND NOT EXISTS (
		SELECT 1 FROM public.books b
		WHERE b.deleted_at IS NULL
			AND b.title = v.title
			AND b.series_id IS NOT DISTINCT FROM s.id
	);

-- 5b: existing Show Them No Mercy (Gundry, not owned) joins Counterpoints.
UPDATE public.books b
SET series_id = s.id
FROM public.series s
WHERE s.deleted_at IS NULL AND s.abbreviation = 'Counterpoints'
	AND b.id = '19c8ea8e-113a-466d-ae96-b44712da8398'::uuid
	AND b.deleted_at IS NULL
	AND b.series_id IS NULL;

-- ---------------------------------------------------------------------------
-- Book authors and editors.
-- ---------------------------------------------------------------------------
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM (VALUES
	('All for Jesus', NULL::text, 'Robert', 'A.', 'Peterson', 'editor', 0),
	('All for Jesus', NULL::text, 'Sean', 'Michael', 'Lucas', 'editor', 1),
	('Christianity at the Crossroads', NULL::text, 'Michael', 'J.', 'Kruger', 'author', 0),
	('Habits of the Household', NULL::text, 'Justin', 'Whitmel', 'Earley', 'author', 0),
	('The Common Rule', NULL::text, 'Justin', 'Whitmel', 'Earley', 'author', 0),
	('A Heart Aflame for God', NULL::text, 'Matthew', 'C.', 'Bingham', 'author', 0),
	('You''re Only Human', NULL::text, 'Kelly', 'M.', 'Kapic', 'author', 0),
	('Infinite Jest', NULL::text, 'David', 'Foster', 'Wallace', 'author', 0),
	('Two Views on Women in Ministry', 'Counterpoints', 'James', 'R.', 'Beck', 'editor', 0),
	('Evangelical Truth', NULL::text, 'John', NULL::text, 'Stott', 'author', 0),
	('A Textual Commentary on the Greek New Testament', NULL::text, 'H. A. G.', NULL::text, 'Houghton', 'author', 0)
) AS v(title, series_abbr, first_name, middle_name, last_name, role, sort_order)
LEFT JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b
	ON b.title = v.title AND b.series_id IS NOT DISTINCT FROM s.id AND b.deleted_at IS NULL
JOIN public.people p
	ON p.deleted_at IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);

-- ---------------------------------------------------------------------------
-- Essays.
-- ---------------------------------------------------------------------------
CREATE TEMP TABLE _dec2_essays (
	book_title text, series_abbr text, essay_title text,
	page_start int, page_end int,
	first_name text, middle_name text, last_name text
);

INSERT INTO _dec2_essays VALUES
	('Two Views on Women in Ministry', 'Counterpoints', 'Women in Ministry: An Egalitarian Perspective', NULL, NULL, 'Linda', 'L.', 'Belleville'),
	('Two Views on Women in Ministry', 'Counterpoints', 'Women in Ministry: A Complementarian Perspective', NULL, NULL, 'Craig', 'L.', 'Blomberg'),
	('Two Views on Women in Ministry', 'Counterpoints', 'Women in Ministry: Another Egalitarian Perspective', NULL, NULL, 'Craig', NULL, 'Keener'),
	('Two Views on Women in Ministry', 'Counterpoints', 'Women in Ministry: Another Complementarian Perspective', NULL, NULL, 'Thomas', 'R.', 'Schreiner'),
	('All for Jesus', NULL, 'Here We Stand: Rooted in Grace for Reformation and Transformation', NULL, NULL, 'Bryan', NULL, 'Chapell'),
	('All for Jesus', NULL, 'By His Grace, For His Glory: The Story of Covenant Theological Seminary', NULL, NULL, 'David', 'B.', 'Calhoun'),
	('All for Jesus', NULL, 'The Necessity of Preaching Grace for Progress in Sanctification', NULL, NULL, 'Bryan', NULL, 'Chapell'),
	('All for Jesus', NULL, 'The Greatness of God''s Grace', NULL, NULL, 'Robert', 'A.', 'Peterson'),
	('All for Jesus', NULL, '"But Where Sin Abounded, Grace Did Much More Abound": Lessons from the Book of Genesis', NULL, NULL, 'Robert', 'I.', 'Vasholz'),
	('All for Jesus', NULL, 'The Great Commission as the Conclusion of Matthew''s Gospel', NULL, NULL, 'David', 'W.', 'Chapman'),
	('All for Jesus', NULL, 'Christ-Centered Eschatology in Acts 3:12b–26', NULL, NULL, 'Hans', 'F.', 'Bayer'),
	('All for Jesus', NULL, '"What Is the Nature of True Religion?": Religious Affections and Its American Puritan Context', NULL, NULL, 'Sean', 'Michael', 'Lucas'),
	('All for Jesus', NULL, 'Gospel-Centered Worship and the Regulative Principle', NULL, NULL, 'Mark', 'L.', 'Dalbey'),
	('All for Jesus', NULL, 'God Speaks as a Sage Sometimes: Moving beyond the Merely Prophetic in Preaching', NULL, NULL, 'Zack', NULL, 'Eswine'),
	('All for Jesus', NULL, 'Systematic Theology as a Biblical Discipline', NULL, NULL, 'Michael', 'D.', 'Williams'),
	('All for Jesus', NULL, 'Christ-Centered Ethics', NULL, NULL, 'David', 'Clyde', 'Jones'),
	('All for Jesus', NULL, 'Christ-Centered Educational Ministry: An Overview of Frameworks and Practices', NULL, NULL, 'Donald', NULL, 'Guthrie'),
	('All for Jesus', NULL, 'The Search for Truth in Psychology and Counseling', NULL, NULL, 'Richard', NULL, 'Winter'),
	('All for Jesus', NULL, 'Grace-Shaped Counseling', NULL, NULL, 'Daniel', 'W.', 'Zink'),
	('All for Jesus', NULL, 'Christ-Centered Missions', NULL, NULL, 'J.', 'Nelson', 'Jennings'),
	('All for Jesus', NULL, 'Pastoral Learning after Seminary', NULL, NULL, 'Robert', 'W.', 'Burns'),
	('All for Jesus', NULL, 'Christianity and the Arts', NULL, NULL, 'Jerram', NULL, 'Barrs'),
	('All for Jesus', NULL, 'Grace-Centered Church Planting', NULL, NULL, 'Philip', 'D.', 'Douglass'),
	('All for Jesus', NULL, 'What the Reader Wants and the Translator Can Give: 1 John as a Test Case', 333, 359, 'C.', 'John', 'Collins'),
	('All for Jesus', NULL, 'The Lord Is Against Me!: A Sermon on the Book of Ruth', NULL, NULL, 'Jay', NULL, 'Sklar'),
	('All for Jesus', NULL, 'To Know and Be Known: How Christ''s Love Moves Us into Intimacy, Humility, and Risk: A Sermon on John 13:1–17', NULL, NULL, 'Greg', NULL, 'Perry');

INSERT INTO public.essays (essay_title, parent_book_id, page_start, page_end, created_by)
SELECT v.essay_title, b.id, v.page_start, v.page_end, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM _dec2_essays v
LEFT JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b
	ON b.title = v.book_title AND b.series_id IS NOT DISTINCT FROM s.id AND b.deleted_at IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.essays e
	WHERE e.parent_book_id = b.id AND e.essay_title = v.essay_title AND e.deleted_at IS NULL
);

INSERT INTO public.essay_authors (essay_id, person_id, role, sort_order)
SELECT e.id, p.id, 'author', 0
FROM _dec2_essays v
LEFT JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b
	ON b.title = v.book_title AND b.series_id IS NOT DISTINCT FROM s.id AND b.deleted_at IS NULL
JOIN public.essays e
	ON e.parent_book_id = b.id AND e.essay_title = v.essay_title AND e.deleted_at IS NULL
JOIN public.people p
	ON p.deleted_at IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.essay_authors ea
	WHERE ea.essay_id = e.id AND ea.person_id = p.id
);

DROP TABLE _dec2_essays;
