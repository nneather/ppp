-- =============================================================================
-- Contacts: "need to add" flag
-- Filed: 2026-12-01
--
-- Free-text reminder that someone tied to this contact is missing from the CRM
-- (a spouse on the Christmas list, later a kid). NULL = no flag. Cleared by hand
-- once the person is added to the household.
--
-- HOW TO APPLY:
--   npm run supabase:db:push:dry → review → npm run supabase:db:push
-- =============================================================================

alter table public.contacts
  add column if not exists needs_to_add text;

comment on column public.contacts.needs_to_add is
  'Who still needs adding for this contact (e.g. "spouse", "kid"). NULL = nothing pending.';
