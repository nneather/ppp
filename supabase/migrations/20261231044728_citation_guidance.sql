-- 387 — Citation guidance on books and articles.
--
-- Marks whether a book or article (essay) is still worth citing in a new
-- paper. Separate from books.rating (1–5 stars). First use: the 1929 ISBE
-- (1955 Eerdmans reprint), where some articles hold up and some are dated.
--
-- Additive only: two nullable columns on each table plus a CHECK. No RLS
-- change; existing books/essays policies already cover the new columns.
-- Data marking the ISBE rows ships in a separate migration.

ALTER TABLE public.books
	ADD COLUMN IF NOT EXISTS citation_guidance text NULL,
	ADD COLUMN IF NOT EXISTS citation_guidance_note text NULL;

ALTER TABLE public.essays
	ADD COLUMN IF NOT EXISTS citation_guidance text NULL,
	ADD COLUMN IF NOT EXISTS citation_guidance_note text NULL;

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM pg_constraint
		WHERE conname = 'books_citation_guidance_check'
			AND conrelid = 'public.books'::regclass
	) THEN
		ALTER TABLE public.books
			ADD CONSTRAINT books_citation_guidance_check
			CHECK (
				citation_guidance IS NULL
				OR citation_guidance IN ('recommended', 'historic_only', 'avoid')
			);
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM pg_constraint
		WHERE conname = 'essays_citation_guidance_check'
			AND conrelid = 'public.essays'::regclass
	) THEN
		ALTER TABLE public.essays
			ADD CONSTRAINT essays_citation_guidance_check
			CHECK (
				citation_guidance IS NULL
				OR citation_guidance IN ('recommended', 'historic_only', 'avoid')
			);
	END IF;
END
$$;

COMMENT ON COLUMN public.books.citation_guidance IS
	'Citation guidance for new papers. NULL = no guidance. recommended = prefer it; historic_only = cite only as a historic voice; avoid = dated/unreliable, skip for new papers (paper source suggestions leave it out). Separate from rating.';
COMMENT ON COLUMN public.books.citation_guidance_note IS
	'Short plain-language reason for citation_guidance (e.g. "1929 article; superseded by later archaeology").';
COMMENT ON COLUMN public.essays.citation_guidance IS
	'Citation guidance for this article in new papers. NULL = follow the parent book. recommended = prefer it; historic_only = cite only as a historic voice; avoid = dated/unreliable, skip for new papers (paper source suggestions leave it out).';
COMMENT ON COLUMN public.essays.citation_guidance_note IS
	'Short plain-language reason for citation_guidance on this article.';
