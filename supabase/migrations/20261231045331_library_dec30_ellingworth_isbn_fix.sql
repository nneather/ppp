-- library_dec30_ellingworth_isbn_fix: correct Paul Ellingworth, Commentary on Hebrews (NIGTC) (decision 388)
-- The row carried 9780802823953, which belongs to George W. Knight III, The Pastoral Epistles (NIGTC).
-- 9780802824202 is Ellingworth's US Eerdmans hardcover (1993), verified on Open Library. Checksum passes.
-- Idempotent: guarded by id and the old ISBN. DML only.

UPDATE public.books
SET isbn = '9780802824202'
WHERE id = 'd1b907fb-1c27-41f9-80be-f2ed98345ee5'
  AND isbn = '9780802823953';
