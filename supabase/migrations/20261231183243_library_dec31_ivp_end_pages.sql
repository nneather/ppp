-- library_dec31_ivp_end_pages: correct derived article end pages in the IVP dictionaries loaded on 2026-12-31 (decision 412)
-- Parker approved 2026-12-31: "Go ahead and" (correct end pages across the IVP dictionaries indexed this month).
-- The Dec 31 loads set page_end = next article's start page minus 1. In the IVP dictionaries a new article usually
-- starts partway down a page, so an article normally ends on the page where the next article starts.
-- Example: DLNT "Virtues and Vices" (1190) is followed by "Visions, Ecstatic Experience" (1194); true end 1194 (fixed by hand earlier).
-- Rule: for live rows (deleted_at is null) with numeric pages, ordered by numeric page_start within the same book,
-- set page_end = next article's page_start only where page_end = next start - 1 (i.e. it was derived).
-- If the next article starts on the same page, that gives page_end = page_start.
-- Left alone: rows whose page_end already equals the next start (DLNT "Virtues and Vices"; DOTH B "Canaan, Canaanites",
-- "Jeroboam", "Judges, Book of", "Rehoboam", entered earlier from printed citations), the last article of each book
-- (page_end NULL), DNTB "Vineyard Text (4Q500)" (shares p. 1257 with the next article, already ends 1257),
-- and DOTH B "Shechem" (889-892, entered 2026-10-24 from Parker's paper citation; the next article, "Shiloh", starts 893,
-- so the cited range says Shechem ends on 892).
-- DPL 2nd ed. (c1d69b7a) is not included: its articles were loaded from the publisher's table of contents with start pages only,
-- and every page_end is NULL, so nothing was derived.
-- Soft-deleted rows (the 34 DNTB cross-reference placeholders) are ignored both as targets and as "next article".
-- Idempotent: after the update, page_end = next start, so a rerun matches nothing. DML only. No deletes.

WITH target_books(id) AS (VALUES
	('e2229586-36a5-48c5-8b4d-aad2b7b874b2'::uuid), -- DLNT
	('abf8e1af-36ec-4076-a8a0-423fec13f1db'::uuid), -- DNTB
	('49ea390b-fbcb-4113-856d-6e02b411c08e'::uuid), -- DPL 1st ed.
	('09696579-b466-4440-bcac-8fb0b757d85c'::uuid), -- DJG 1st ed.
	('b38db50f-53fc-40b4-9350-93c6cfa4ebfd'::uuid), -- DJG 2nd ed.
	('00559262-d760-4208-94a2-d50d87ff0194'::uuid), -- DOT Prophets
	('2d7c0db2-fa01-44f3-bf72-b3abc5d069f7'::uuid), -- DOT Wisdom, Poetry & Writings
	('241b0487-5b2e-4129-832e-47423f1d53e7'::uuid), -- DOT Historical Books
	('9b02d3d2-fce5-4a73-a144-d6d2fe4ba782'::uuid)  -- DOT Pentateuch
),
live AS (
	SELECT e.id, e.parent_book_id, e.essay_title, e.page_start, e.page_end, e.created_at,
		e.page_start::int AS ps,
		CASE WHEN e.page_end ~ '^[0-9]+$' THEN e.page_end::int END AS pe
	FROM public.essays e
	JOIN target_books b ON b.id = e.parent_book_id
	WHERE e.deleted_at IS NULL
		AND e.page_start ~ '^[0-9]+$'
),
ordered AS (
	SELECT l.*,
		lead(l.ps) OVER (PARTITION BY l.parent_book_id ORDER BY l.ps, l.created_at, l.id) AS next_ps
	FROM live l
)
UPDATE public.essays e
SET page_end = o.next_ps::text
FROM ordered o
WHERE e.id = o.id
	AND o.next_ps IS NOT NULL
	AND o.pe = o.next_ps - 1
	AND NOT (o.parent_book_id = '241b0487-5b2e-4129-832e-47423f1d53e7'::uuid
		AND o.essay_title = 'Shechem' AND o.page_start = '889' AND o.page_end = '892');
