-- Quote entries on study notes (decision 410, provisional number).
-- A note on a study source may carry a quote from the page alongside the
-- owner's comment (`body`). Quote-only entries store body = ''. Plain reading
-- notes keep quote null and behave as before.
-- Additive and idempotent: two nullable columns, the body check loosened to
-- "body or quote is non-blank". No data is changed or removed.

alter table public.study_notes add column if not exists quote text;
alter table public.study_notes add column if not exists sort_order integer;

comment on column public.study_notes.quote is
  'Quoted passage from the source page. Null on plain reading notes.';
comment on column public.study_notes.sort_order is
  'Order of quote entries within one study source (nulls last, then created_at).';

alter table public.study_notes drop constraint if exists study_notes_body_not_blank;
alter table public.study_notes add constraint study_notes_body_not_blank check (
  length(btrim(body)) > 0
  or length(btrim(coalesce(quote, ''))) > 0
);

-- Already created by 20261024220000_studies_notes.sql; kept here so the
-- source_id lookup is guaranteed wherever this migration runs.
create index if not exists study_notes_source_id_idx
  on public.study_notes (source_id);
