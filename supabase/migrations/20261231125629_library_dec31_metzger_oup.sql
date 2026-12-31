-- library_dec31_metzger_oup: set Metzger, The Text of the New Testament (2nd ed., 1968), to Oxford University Press
-- Follows decision 389 (library_dec31_dated_reference_guidance).
-- Parker, 2026-12-31: "Since second edition Metzger was 1968, I don't think it has an isbn" and "Metzger is Oxford University Press".
-- Links the existing Oxford University Press publisher row. Place stays Oxford, the registry default and the place used by most OUP books in PPP.
-- ISBN stays NULL. The books_list_denorm_refresh trigger updates the display fields.
-- Idempotent guarded UPDATE. DML only. No deletes.

UPDATE public.books b
SET publisher = 'Oxford University Press',
	publisher_id = '2d99214c-4b11-4ec1-ac8f-b2fd1e4b73f2',
	publisher_location = 'Oxford'
WHERE b.id = 'e6b58063-60a8-48d4-934e-cb9f99b6bf33'
AND b.title = 'The Text of the New Testament'
AND b.deleted_at IS NULL
AND b.owned
AND b.isbn IS NULL
AND b.publisher = 'Clarendon Press'
AND b.publisher_id IS NULL
AND EXISTS (
	SELECT 1 FROM public.publishers p
	WHERE p.id = '2d99214c-4b11-4ec1-ac8f-b2fd1e4b73f2'
	AND p.canonical_name = 'Oxford University Press'
	AND p.deleted_at IS NULL
);
