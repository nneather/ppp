-- library_dec31_ndt_dpl2_end_pages: extend the end-page rule of decision 412 to NDT 2nd ed. and DPL 2nd ed. (decision 413)
-- Follow-up to 20261231183243_library_dec31_ivp_end_pages.sql.
-- Rule: for live rows (deleted_at is null) with numeric start pages, ordered by numeric page_start within the same book,
-- page_end = the next live article's page_start. If the next article starts on the same page, the article is single-page.
-- NDT 2nd ed.: page_end was derived as the next strictly later start page minus 1 (decision 396).
--   Change only those derived values: next immediate start minus 1, or, when the next article starts on the same page,
--   the next strictly later start minus 1. Other NDT end pages are left alone.
-- DPL 2nd ed.: start pages came from the publisher's table of contents; fill page_end only where it is NULL.
-- Left alone: NDT "Ethiopian Orthodox theology" (no page), the last article of each book, soft-deleted rows,
-- and every other book, including DOT Historical Books "Shechem" (cited range 889-892).
-- Idempotent: after the update, page_end = next start, so a rerun changes nothing. DML only. No deletes.

WITH live AS (
	SELECT e.id, e.parent_book_id, e.page_end, e.created_at,
		e.page_start::int AS ps,
		CASE WHEN e.page_end ~ '^[0-9]+$' THEN e.page_end::int END AS pe
	FROM public.essays e
	WHERE e.parent_book_id IN (
		'4fbce885-675c-4444-bf64-90460b6af543'::uuid, -- NDT 2nd ed.
		'c1d69b7a-4b80-41ae-afc4-cb500c567096'::uuid  -- DPL 2nd ed.
	)
	AND e.deleted_at IS NULL
	AND e.page_start ~ '^[0-9]+$'
),
ordered AS (
	SELECT l.*,
		lead(l.ps) OVER (PARTITION BY l.parent_book_id ORDER BY l.ps, l.created_at, l.id) AS next_ps,
		(SELECT min(x.ps) FROM live x WHERE x.parent_book_id = l.parent_book_id AND x.ps > l.ps) AS later_ps
	FROM live l
)
UPDATE public.essays e
SET page_end = o.next_ps::text
FROM ordered o
WHERE e.id = o.id
	AND e.deleted_at IS NULL
	AND o.next_ps IS NOT NULL
	AND e.page_end IS DISTINCT FROM o.next_ps::text
	AND (
		(o.parent_book_id = '4fbce885-675c-4444-bf64-90460b6af543'::uuid
			AND e.page_end = o.page_end
			AND (o.pe = o.next_ps - 1 OR (o.next_ps = o.ps AND o.pe = o.later_ps - 1)))
		OR
		(o.parent_book_id = 'c1d69b7a-4b80-41ae-afc4-cb500c567096'::uuid
			AND e.page_end IS NULL)
	);
