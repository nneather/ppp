-- Gut-feel triage rating on study sources (decision 411).
-- A quick owner judgement while skimming: Key, Maybe, or Skip. Null = unrated.
-- Separate from `usage` (candidate / consulted / cited), which tracks what the
-- paper actually uses and drives the compiled bibliography. Triage never
-- changes the bibliography.
-- Additive and idempotent: one nullable column plus its check. No data is
-- changed or removed. The existing trg_audit_paper_sources trigger
-- (write_audit_log) records changes to the new column with the rest of the row.

alter table public.study_sources add column if not exists triage_rating text;

alter table public.study_sources drop constraint if exists study_sources_triage_rating_check;
alter table public.study_sources add constraint study_sources_triage_rating_check
  check (triage_rating is null or triage_rating in ('key', 'maybe', 'skip'));

comment on column public.study_sources.triage_rating is
  'Owner gut-feel triage: key, maybe, or skip. Null = unrated. Independent of usage.';
