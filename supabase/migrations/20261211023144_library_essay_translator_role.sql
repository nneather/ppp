-- library_essay_translator_role (2026-12-10)
-- Owner (Dec 10): record translators for the works inside the Harvard Classics volumes.
-- essay_authors.role only allowed 'author' (baseline CHECK). Widen it to also allow 'translator',
-- matching book_authors (author / editor / translator). Existing rows are untouched.
-- The app shows translators as "trans. Name" on contents rows and keeps them out of the author fields.

ALTER TABLE public.essay_authors DROP CONSTRAINT IF EXISTS essay_authors_role_check;
ALTER TABLE public.essay_authors
	ADD CONSTRAINT essay_authors_role_check CHECK (role IN ('author', 'translator'));
