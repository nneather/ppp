-- DB health audit (2026-12-10): add btree indexes on foreign keys that the app
-- filters or joins on but had no covering index (Supabase advisor 0001).
-- Additive only. Plain CREATE INDEX (not CONCURRENTLY) is fine at this size
-- (largest table here, scripture_references, is ~38k rows).
-- Intentionally skipped: the ~54 *_created_by FKs. PPP is single-user, every
-- created_by is the same profile, and nothing queries by it.
-- See docs/decisions/364-db-health-audit.md.

-- Library
CREATE INDEX IF NOT EXISTS idx_books_series_id ON public.books (series_id);
CREATE INDEX IF NOT EXISTS idx_scripture_references_essay_id ON public.scripture_references (essay_id);
CREATE INDEX IF NOT EXISTS idx_book_ancient_coverage_book_id ON public.book_ancient_coverage (book_id);
CREATE INDEX IF NOT EXISTS idx_book_ancient_coverage_ancient_text_id ON public.book_ancient_coverage (ancient_text_id);
CREATE INDEX IF NOT EXISTS idx_book_ancient_coverage_essay_id ON public.book_ancient_coverage (essay_id);
CREATE INDEX IF NOT EXISTS idx_book_bible_coverage_bible_book ON public.book_bible_coverage (bible_book);
CREATE INDEX IF NOT EXISTS idx_book_topics_essay_id ON public.book_topics (essay_id);
CREATE INDEX IF NOT EXISTS idx_book_loan_messages_template_id ON public.book_loan_messages (template_id);

-- Studies
CREATE INDEX IF NOT EXISTS idx_study_notes_bible_book ON public.study_notes (bible_book);

-- Contacts / postcards / email
CREATE INDEX IF NOT EXISTS idx_contact_list_members_contact_id ON public.contact_list_members (contact_id);
CREATE INDEX IF NOT EXISTS idx_contact_list_members_household_id ON public.contact_list_members (household_id);
CREATE INDEX IF NOT EXISTS idx_postcard_sends_household_id ON public.postcard_sends (household_id);
CREATE INDEX IF NOT EXISTS idx_email_template_bindings_template_id ON public.email_template_bindings (template_id);

-- Invoicing
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON public.invoices (client_id);
CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice_id ON public.invoice_line_items (invoice_id);
CREATE INDEX IF NOT EXISTS idx_client_rates_client_id ON public.client_rates (client_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_invoice_id ON public.time_entries (invoice_id);
