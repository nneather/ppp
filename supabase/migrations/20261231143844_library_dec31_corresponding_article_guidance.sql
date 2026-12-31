-- library_dec31_corresponding_article_guidance: clear DPL 1st ed. cautions where the 2nd edition has no corresponding article (decision 409)
-- Parker: "If there is no corresponding article in the second edition, then it should not be cautioned in the first."
-- Reviews the 34 DPL 1st ed. articles previously counted as overlapping only through a renamed or same-topic heading,
-- including the renamed historic_only matches.
-- Rejected overlaps (no genuinely corresponding 2nd-edition article):
--   Death of Christ -> "Death" / "Atonement": "Death" is a different short topic, and "Atonement" is broader.
--   Emperors, Roman -> "Empire": the emperors are not the same subject as the empire.
--   Expiation, Propitiation, Mercy Seat -> "Atonement": the hilasterion article is subsumed under the broader atonement topic.
--   Rewards -> "Almsgiving and Rewards": rewards is only one part of a combined article.
-- DJG 1st ed. renamed-heading overlaps were reviewed against the same rule. None were rejected.
-- Touches only citation_guidance and citation_guidance_note, and only on the rejected rows.
-- Idempotent. DML only. No deletes.

UPDATE public.essays e
SET citation_guidance = NULL,
	citation_guidance_note = NULL
WHERE e.parent_book_id = '49ea390b-fbcb-4113-856d-6e02b411c08e'::uuid
	AND e.deleted_at IS NULL
	AND e.essay_title IN (
		'Death of Christ',
		'Emperors, Roman',
		'Expiation, Propitiation, Mercy Seat',
		'Rewards'
	)
	AND (e.citation_guidance IS NOT NULL OR e.citation_guidance_note IS NOT NULL);
