-- library_data_audit (2026-12-11)
-- Overnight library data audit. DML only, idempotent, guarded on old values.
--   1. Publisher registry: 10 new imprints (additive); link unlinked books whose
--      publisher text matches a registry name/alias (same normalize rule as the
--      original backfill, unique matches only).
--   2. Blank cities: fill from the one city every other book with the same
--      unlinked publisher text already uses.
--   3. ISBN fixes: 2 wrong-book ISBNs replaced (Open Library title match);
--      3 missing years / 1 missing publisher filled from an exact ISBN match.
--   4. People: 5 same-person duplicates merged (links moved, old row soft-deleted
--      with merged_into_id, alternate spelling kept in aliases) + 1 title typo.
-- Nothing is hard-deleted. essays.page_start/page_end are not touched.

-- 1a. New registry rows (canonical_name is unique among live rows).
INSERT INTO public.publishers (canonical_name, default_location, aliases)
SELECT v.canonical_name, v.default_location, v.aliases
FROM (VALUES
	('Harvard University Press', 'Cambridge, MA', ARRAY['Harvard U.P.', 'Harvard University Press)']),
	('W. W. Norton', 'New York', ARRAY['W. W. Norton & Company', 'W.W. Norton', 'W W Norton & Co Inc (Np)', 'W. W. Norton & Co.', 'Norton', 'Norton & Company, Incorporated, W. W.', 'Norton & Company Limited, W. W.']),
	('Houghton Mifflin', 'Boston', ARRAY['Houghton Mifflin Co.', 'Houghton Mifflin Company']),
	('HarperCollins', NULL, ARRAY['HarperCollins Publishers', 'Harpercollins', 'HarperCollins Publishers Ltd']),
	('Dover Publications', 'New York', ARRAY['Dover Publications, Incorporated']),
	('Kregel Publications', 'Grand Rapids, MI', ARRAY['Kregel Academic', 'Kregel Academic & Professional', 'Kregel']),
	('Jewish Publication Society', 'Philadelphia', ARRAY['Jewish Publication Society of America']),
	('Concordia Publishing House', 'Saint Louis', ARRAY['Concordia Pub. House']),
	('Yale University Press', 'New Haven, CT', ARRAY[]::text[]),
	('Indiana University Press', 'Bloomington, IN', ARRAY[]::text[])
) AS v(canonical_name, default_location, aliases)
WHERE NOT EXISTS (
	SELECT 1 FROM public.publishers p
	WHERE p.canonical_name = v.canonical_name AND p.deleted_at IS NULL
);

-- 1b. Link unlinked books to a registry imprint (unique key matches only).
WITH reg AS (
	SELECT p.id, public.normalize_publisher_text(p.canonical_name) AS k
	FROM public.publishers p WHERE p.deleted_at IS NULL
	UNION
	SELECT p.id, public.normalize_publisher_text(a)
	FROM public.publishers p, unnest(p.aliases) AS a WHERE p.deleted_at IS NULL
),
uniq AS (
	SELECT k, (array_agg(DISTINCT id))[1] AS id
	FROM reg WHERE k <> ''
	GROUP BY k HAVING count(DISTINCT id) = 1
)
UPDATE public.books b
SET publisher_id = u.id, updated_at = now()
FROM uniq u
WHERE b.deleted_at IS NULL
	AND b.publisher_id IS NULL
	AND b.publisher IS NOT NULL
	AND public.normalize_publisher_text(b.publisher) = u.k;

-- 1c. From Paradise to the Promised Land: blank publisher, ISBN says Baker Academic.
UPDATE public.books b
SET publisher = 'Baker Academic',
	publisher_id = (SELECT id FROM public.publishers WHERE canonical_name = 'Baker Academic' AND deleted_at IS NULL),
	updated_at = now()
WHERE b.deleted_at IS NULL
	AND b.isbn = '9781540963406'
	AND b.title = 'From Paradise to the Promised Land'
	AND (b.publisher IS NULL OR b.publisher = '');

-- 2. Blank cities: only where every other book with the same unlinked
-- publisher text agrees on one city (Fortress Press deliberately skipped, 341).
WITH known AS (
	SELECT publisher, min(publisher_location) AS loc
	FROM public.books
	WHERE deleted_at IS NULL AND publisher IS NOT NULL AND publisher <> ''
		AND publisher_location IS NOT NULL AND publisher_location <> ''
	GROUP BY publisher HAVING count(DISTINCT publisher_location) = 1
)
UPDATE public.books b
SET publisher_location = k.loc, updated_at = now()
FROM known k
WHERE b.deleted_at IS NULL
	AND b.publisher_id IS NULL
	AND b.publisher = k.publisher
	AND b.publisher <> 'Fortress Press'
	AND (b.publisher_location IS NULL OR b.publisher_location = '');

-- 3a. Wrong-book ISBNs (the old value resolves to a different book on Open Library).
UPDATE public.books SET isbn = '9781596384682', updated_at = now()
WHERE deleted_at IS NULL AND title = 'Recovering Eden: Ecclesiastes' AND isbn = '9781596384484';
UPDATE public.books SET isbn = '9780875526508', updated_at = now()
WHERE deleted_at IS NULL AND title = 'Faith in the Face of Apostasy: Elijah & Elisha' AND isbn = '9780875526089';

-- 3b. Missing years from an exact ISBN match (title and author agree).
UPDATE public.books SET year = 2006, updated_at = now()
WHERE deleted_at IS NULL AND title = 'Persons' AND isbn = '9780199281817' AND year IS NULL;
UPDATE public.books SET year = 1997, updated_at = now()
WHERE deleted_at IS NULL AND title = 'Sancti Romani Melodi cantica' AND isbn = '9780198152446' AND year IS NULL;
UPDATE public.books SET year = 2018, updated_at = now()
WHERE deleted_at IS NULL AND title = 'Orthodoxy' AND isbn = '9781717326393' AND year IS NULL;

-- 4a. People merges (same logic as library_merge_people, minus the owner check).
DO $merge$
DECLARE
	r record;
BEGIN
	FOR r IN
		SELECT * FROM (VALUES
			('f9aa3ddf-eccd-4a33-905e-b1cda35b73b4'::uuid, 'a6592a60-f3d6-44fc-8a54-54ef03bf78e1'::uuid, NULL::text),
			('ca26c61c-2f0b-5880-b550-d6feb003100a'::uuid, '8309b2d0-c65e-57fb-b768-a8bff569b1e3'::uuid, NULL::text),
			('8c5dcef1-dd88-45db-830c-c8ee9a34c0b5'::uuid, '41d126be-9ae2-4dd9-8c40-e2950edf6391'::uuid, 'Ralph Waldo Emmerson'),
			('190682ee-cc1c-494b-94be-200dc90152d3'::uuid, 'cd685c0c-349b-5b7d-98c2-2d16e2cbf1a7'::uuid, 'Ben Witherington'),
			('3c8e5661-e832-4e77-a853-76e3046c681d'::uuid, '48448438-50fc-4cfe-95c4-c57a4ec99ded'::uuid, 'Van Dixhoorn')
		) AS v(canonical, gone, alias)
	LOOP
		CONTINUE WHEN NOT EXISTS (SELECT 1 FROM public.people WHERE id = r.canonical AND deleted_at IS NULL)
			OR NOT EXISTS (SELECT 1 FROM public.people WHERE id = r.gone AND deleted_at IS NULL);

		DELETE FROM public.book_authors ba USING public.book_authors bc
		WHERE ba.person_id = r.gone AND bc.book_id = ba.book_id AND bc.role = ba.role AND bc.person_id = r.canonical;
		UPDATE public.book_authors SET person_id = r.canonical WHERE person_id = r.gone;

		DELETE FROM public.essay_authors ea USING public.essay_authors ec
		WHERE ea.person_id = r.gone AND ec.essay_id = ea.essay_id AND ec.person_id = r.canonical;
		UPDATE public.essay_authors SET person_id = r.canonical WHERE person_id = r.gone;

		UPDATE public.journal_article_authors SET person_id = r.canonical WHERE person_id = r.gone;

		UPDATE public.people
		SET aliases = CASE WHEN r.alias IS NOT NULL AND NOT (r.alias = ANY (aliases)) THEN aliases || r.alias ELSE aliases END,
			updated_at = now()
		WHERE id = r.canonical;

		UPDATE public.people SET merged_into_id = r.canonical, deleted_at = now(), updated_at = now()
		WHERE id = r.gone;
	END LOOP;
END
$merge$;

-- 4b. Title typo that matched the misspelled person.
UPDATE public.books SET title = 'Collected Works of Ralph Waldo Emerson', updated_at = now()
WHERE deleted_at IS NULL AND title = 'Collected Works of Ralph Waldo Emmerson';
