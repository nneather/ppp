-- Detailed "search inside books" over essays / dictionary articles / Harvard Classics works.
-- Additive only: two indexes + two SECURITY INVOKER functions (RLS on essays, essay_authors, people, books still applies).

create index if not exists idx_essays_parent_book_live on public.essays (parent_book_id) where deleted_at is null;
create index if not exists idx_essays_title_trgm on public.essays using gin (essay_title extensions.gin_trgm_ops);
create index if not exists idx_essay_authors_person on public.essay_authors (person_id);

-- Every whitespace-separated word in p_q must match the essay title OR a contributor name.
-- p_person: every word must match a contributor name. p_kind: 'reference' | 'harvard' | 'essay'.
create or replace function public.search_essays(
	p_q text default null,
	p_person text default null,
	p_book_id uuid default null,
	p_series_id uuid default null,
	p_kind text default null,
	p_include_unowned boolean default false,
	p_limit integer default 25,
	p_offset integer default 0
)
returns table (
	essay_id uuid,
	essay_title text,
	page_start text,
	page_end text,
	book_id uuid,
	book_title text,
	book_subtitle text,
	volume_number text,
	series_id uuid,
	series_name text,
	kind text,
	contributors jsonb,
	total_count bigint
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
	with q_tokens as (
		select replace(replace(replace(t, '\', '\\'), '%', '\%'), '_', '\_') as tok
		from regexp_split_to_table(coalesce(p_q, ''), '\s+') as t
		where t <> ''
	),
	p_tokens as (
		select replace(replace(replace(t, '\', '\\'), '%', '\%'), '_', '\_') as tok
		from regexp_split_to_table(coalesce(p_person, ''), '\s+') as t
		where t <> ''
	),
	base as (
		select
			e.id, e.essay_title, e.page_start, e.page_end, e.created_at,
			b.id as book_id, b.title as book_title, b.subtitle as book_subtitle,
			b.volume_number, b.title_sort_key,
			s.id as series_id, s.name as series_name,
			case
				when s.abbreviation = 'HC' then 'harvard'
				when b.work_type = 'reference_work'
					or b.genre in ('Biblical Reference', 'Reference', 'Greek Language Tools') then 'reference'
				else 'essay'
			end as kind
		from public.essays e
		join public.books b on b.id = e.parent_book_id
		left join public.series s on s.id = b.series_id
		where e.deleted_at is null
			and b.deleted_at is null
			and (p_include_unowned or b.owned is true)
			and (p_book_id is null or b.id = p_book_id)
			and (p_series_id is null or b.series_id = p_series_id)
			and not exists (
				select 1 from q_tokens qt
				where not (
					e.essay_title ilike '%' || qt.tok || '%'
					or exists (
						select 1 from public.essay_authors ea
						join public.people p on p.id = ea.person_id
						where ea.essay_id = e.id and p.deleted_at is null
							and concat_ws(' ', p.first_name, p.middle_name, p.last_name) ilike '%' || qt.tok || '%'
					)
				)
			)
			and not exists (
				select 1 from p_tokens pt
				where not exists (
					select 1 from public.essay_authors ea
					join public.people p on p.id = ea.person_id
					where ea.essay_id = e.id and p.deleted_at is null
						and concat_ws(' ', p.first_name, p.middle_name, p.last_name) ilike '%' || pt.tok || '%'
				)
			)
	),
	filtered as (
		select base.*, count(*) over () as total_count
		from base
		where p_kind is null or p_kind = '' or base.kind = p_kind
	)
	select
		f.id, f.essay_title, f.page_start, f.page_end,
		f.book_id, f.book_title, f.book_subtitle, f.volume_number,
		f.series_id, f.series_name, f.kind,
		coalesce((
			select jsonb_agg(
				jsonb_build_object(
					'name',
					concat_ws(' ', p.first_name,
						case when p.middle_name is not null and p.middle_name <> '' then left(p.middle_name, 1) || '.' end,
						p.last_name, p.suffix),
					'role', ea.role
				)
				order by (ea.role = 'translator'), ea.sort_order
			)
			from public.essay_authors ea
			join public.people p on p.id = ea.person_id
			where ea.essay_id = f.id
		), '[]'::jsonb) as contributors,
		f.total_count
	from filtered f
	order by
		(lower(f.essay_title) = lower(btrim(coalesce(p_q, '')))) desc,
		(lower(f.essay_title) like lower(btrim(coalesce(p_q, ''))) || '%') desc,
		f.title_sort_key nulls last,
		nullif(regexp_replace(coalesce(f.volume_number, ''), '\D', '', 'g'), '')::int nulls last,
		f.created_at,
		f.id
	limit greatest(p_limit, 0)
	offset greatest(p_offset, 0)
$$;

-- Series that have essay rows in owned books, for the filter dropdown.
create or replace function public.essay_series_options()
returns table (series_id uuid, series_name text, essay_count bigint)
language sql
stable
security invoker
set search_path = public
as $$
	select s.id, s.name, count(e.id)
	from public.essays e
	join public.books b on b.id = e.parent_book_id
	join public.series s on s.id = b.series_id
	where e.deleted_at is null and b.deleted_at is null and b.owned is true
	group by s.id, s.name
	order by s.name
$$;

revoke execute on function public.search_essays(text, text, uuid, uuid, text, boolean, integer, integer) from public, anon;
grant execute on function public.search_essays(text, text, uuid, uuid, text, boolean, integer, integer) to authenticated;
revoke execute on function public.essay_series_options() from public, anon;
grant execute on function public.essay_series_options() to authenticated;
