-- library_nbd_editions_calvin_lcc (decision 362, part 2)
-- Additive: three nullable columns on series + INSERT/UPDATE only. Idempotent.

-- 1. Outer numbered series for a set-series (Calvin McNeill/Battles = LCC 20–21). The formatter prints
--    "LCC 20–21" in notes and "Library of Christian Classics 20–21" in the bibliography.
ALTER TABLE public.series ADD COLUMN IF NOT EXISTS parent_series_name text;
ALTER TABLE public.series ADD COLUMN IF NOT EXISTS parent_series_abbreviation text;
ALTER TABLE public.series ADD COLUMN IF NOT EXISTS parent_series_numbers text;
COMMENT ON COLUMN public.series.parent_series_numbers IS 'Volume numbers of the whole set inside the parent series, e.g. 20–21 (decision 362).';

UPDATE public.series SET
	parent_series_name = 'Library of Christian Classics', parent_series_abbreviation = 'LCC',
	parent_series_numbers = '20–21', updated_at = now()
WHERE id = '3a384a44-10b0-4f4d-88e8-c6cb80868919' AND deleted_at IS NULL;

-- Calvin vols 1–2: ISBN 0664220207 / 0664220215 are the 1960 Westminster Press set (Philadelphia), not the 2006 WJK reissue.
UPDATE public.books SET
	publisher = 'Westminster', publisher_id = NULL, publisher_location = 'Philadelphia', updated_at = now()
WHERE id IN ('d361cec2-6689-41c2-a27a-e940f5adf65b', 'a60309ed-1172-4da0-acdd-daa3c0bee404') AND deleted_at IS NULL;

-- 2. New Bible Dictionary: Parker owns both editions. J. D. Douglas is editor, not author.
INSERT INTO public.publishers (canonical_name, default_location, aliases, created_by)
SELECT 'Tyndale House', 'Wheaton, IL', ARRAY['Tyndale House Publishers', 'Tyndale House Pub.']::text[], 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.publishers WHERE canonical_name = 'Tyndale House' AND deleted_at IS NULL);

-- 1st ed. (Eerdmans, 1962): the ISBN on file belonged to the 2nd ed.
UPDATE public.books SET
	edition = '1st ed.', publisher = 'Eerdmans', publisher_id = '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid,
	publisher_location = 'Grand Rapids, MI', year = 1962, isbn = NULL,
	needs_review = false, needs_review_note = NULL, updated_at = now()
WHERE id = 'ee5415ca-512b-4b57-a670-d2409e50692a' AND deleted_at IS NULL;

-- 2nd ed. (Tyndale House, 1982; co-published by IVP, Leicester). Title page: "New Bible Dictionary", organizing editor J. D. Douglas, revision editor N. Hillyer.
UPDATE public.books b SET
	title = 'New Bible Dictionary', edition = '2nd ed.', publisher = 'Tyndale House', publisher_id = pu.id,
	publisher_location = 'Wheaton, IL', year = 1982, isbn = '9780842346672', page_count = 1326,
	needs_review = false, needs_review_note = NULL, updated_at = now()
FROM public.publishers pu
WHERE b.id = 'c789c3cb-b0c2-4200-b099-a1e6d55a01c3' AND b.deleted_at IS NULL
	AND pu.canonical_name = 'Tyndale House' AND pu.deleted_at IS NULL;

UPDATE public.book_authors ba SET role = 'editor'
WHERE ba.book_id IN ('ee5415ca-512b-4b57-a670-d2409e50692a', 'c789c3cb-b0c2-4200-b099-a1e6d55a01c3')
	AND ba.person_id = '1c1e784c-54d1-4588-b1b9-cd01f37044af' AND ba.role = 'author'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors x WHERE x.book_id = ba.book_id AND x.person_id = ba.person_id AND x.role = 'editor');

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT 'c789c3cb-b0c2-4200-b099-a1e6d55a01c3'::uuid, 'd3f5dda5-ce39-473f-a618-fc307952c35b'::uuid, 'editor', 2
WHERE NOT EXISTS (SELECT 1 FROM public.book_authors WHERE book_id = 'c789c3cb-b0c2-4200-b099-a1e6d55a01c3' AND person_id = 'd3f5dda5-ce39-473f-a618-fc307952c35b' AND role = 'editor');
