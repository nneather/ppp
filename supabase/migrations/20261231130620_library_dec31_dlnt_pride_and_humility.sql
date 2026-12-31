-- library_dec31_dlnt_pride_and_humility: add DLNT "Pride and Humility" to the Gold and Pearls paper
-- Parker (2026-12-31): "Add pride and humility, but that's it."
-- Same approach as decision 392. Placed in "Potential articles: dress, gold & jewels", beside DLNT "Virtues and Vices".
-- Idempotent. DML only. No deletes.

INSERT INTO public.study_sources (paper_id, essay_id, usage, group_id, sort_order, notes, created_by)
SELECT 'd402664b-ca63-48fe-8a90-9d2978c643c2'::uuid, e.id, 'candidate', 'b2762304-f190-41f8-8599-4f2d61ed8915'::uuid, 23,
	'DLNT 961. Polhill. Humility as a virtue set against pride and display.',
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM public.essays e
WHERE e.parent_book_id = 'e2229586-36a5-48c5-8b4d-aad2b7b874b2'::uuid
	AND e.essay_title = 'Pride and Humility'
	AND e.page_start = '961'
	AND e.deleted_at IS NULL
	AND NOT EXISTS (
		SELECT 1 FROM public.study_sources ss
		WHERE ss.paper_id = 'd402664b-ca63-48fe-8a90-9d2978c643c2'::uuid AND ss.essay_id = e.id
	);
