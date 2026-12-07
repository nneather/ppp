-- library_collins_all_for_jesus_page_end (2026-12-03)
-- Owner: the Collins essay in All for Jesus ends on page 359, not 362
-- (the next-item-minus-one rule overshot; 359 is the last page of the essay).
-- Idempotent, guarded on the old page_end. DML only.
UPDATE public.essays SET page_end = '359', updated_at = now()
WHERE id = '8fd606c2-9872-46ef-ace5-8d63b2d83737'::uuid
	AND deleted_at IS NULL
	AND parent_book_id = 'abd841ea-6244-4b9d-b4b0-d816ec0f0ff9'::uuid
	AND page_start = '333'
	AND page_end = '362';
