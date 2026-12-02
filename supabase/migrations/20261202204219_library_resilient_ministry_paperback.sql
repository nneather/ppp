-- library_resilient_ministry_paperback: Resilient Ministry is the 2013 IVP
-- paperback (ISBN 9780830841035), not the 2012 ebook (9780830864614).
-- Publisher IVP, Downers Grove, IL, matching The Politics of Ministry.
-- Owner confirm 2026-12-02. Idempotent. DML-only.

UPDATE public.books
SET year = 2013, isbn = '9780830841035', updated_at = now()
WHERE id = '726cbd5b-1096-4b61-849d-8d4cfdd605ea'::uuid
	AND deleted_at IS NULL
	AND isbn = '9780830864614';
