-- =============================================================================
-- "Need to add" step 2 of 2: drop the old contact-level column
-- Filed: 2026-12-01
--
-- Step 1 (20261201190000) moved the flag to households.needs_to_add and copied
-- the only live value (Herm Adams → spouse). The deployed code no longer reads
-- or writes contacts.needs_to_add.
--
-- HOW TO APPLY:
--   npm run supabase:db:push:dry → review → npm run supabase:db:push
-- =============================================================================

alter table public.contacts
  drop column if exists needs_to_add;
