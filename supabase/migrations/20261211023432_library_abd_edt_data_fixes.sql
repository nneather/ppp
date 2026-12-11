-- Owner-approved data corrections (Parker, 2026-12-10).
-- ABD vol 1: match the published index. The index rows for these two were skipped on load, so there is no duplicate to merge.
update public.essays set essay_title = 'Canon: Hebrew Bible', page_start = '837', page_end = '852', updated_at = now()
 where id = '85e6e924-abcf-4bd2-bdd2-9223f5e3f93b' and parent_book_id = '96027142-d8fc-4d27-bf0e-8df7cc48cb8e';
update public.essays set page_start = '1179', page_end = '1202', updated_at = now()
 where id = '0db33144-6e71-402d-a3da-237613cd9193' and parent_book_id = '96027142-d8fc-4d27-bf0e-8df7cc48cb8e';
-- EDT: Parker owns the 3rd edition (Baker Academic, 2017), edited by Treier and Elwell.
update public.books set year = 2017, edition = '3rd ed.', updated_at = now()
 where id = 'b427ed80-62c7-4e00-856c-c39ae0594603';
insert into public.book_authors (book_id, person_id, role, sort_order)
select 'b427ed80-62c7-4e00-856c-c39ae0594603', 'd5cc77ef-31bf-4234-b87a-6722fd5db45f', 'editor', 2
where not exists (select 1 from public.book_authors where book_id = 'b427ed80-62c7-4e00-856c-c39ae0594603' and person_id = 'd5cc77ef-31bf-4234-b87a-6722fd5db45f');
