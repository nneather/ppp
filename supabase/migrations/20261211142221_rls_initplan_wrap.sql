-- RLS initplan speedup. Performance only: same rules, same results.
--
-- Every policy helper (app_is_owner, app_has_module_read, app_is_viewer_writer,
-- app_module_access_level, auth.uid, auth.jwt, current_setting) is wrapped in
-- (SELECT ...) so Postgres evaluates it once per query instead of once per row
-- (Supabase advisor 0003 auth_rls_initplan). Policy names, commands, roles and
-- PERMISSIVE/RESTRICTIVE are untouched: ALTER POLICY without TO keeps them.
--
-- Generated from live pg_policies by scripts/rls-initplan/rls-initplan.mjs and
-- proven equivalent by its `verify` mode. 145 policies (public + storage).
-- NEEDS INDEPENDENT REVIEW BEFORE APPLYING (RLS change). See
-- docs/decisions/367-rls-initplan-wrap.md.

ALTER POLICY "ancient_texts_owner_insert" ON public."ancient_texts"
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "ancient_texts_owner_update" ON public."ancient_texts"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "ancient_texts_select" ON public."ancient_texts"
  USING (((SELECT public.app_is_owner()) OR ((SELECT public.app_has_module_read('library'::text)) AND (deleted_at IS NULL))));

ALTER POLICY "assignments_select" ON public."assignments"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('classwork'::text))));

ALTER POLICY "assignments_write" ON public."assignments"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "audit_log_owner_all" ON public."audit_log"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "bible_books_select" ON public."bible_books"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "book_ancient_coverage_library_read_select" ON public."book_ancient_coverage"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "book_ancient_coverage_owner_all" ON public."book_ancient_coverage"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_ancient_coverage_viewer_write" ON public."book_ancient_coverage"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_authors_library_read_select" ON public."book_authors"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "book_authors_owner_all" ON public."book_authors"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_authors_viewer_write" ON public."book_authors"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_bible_coverage_library_read_select" ON public."book_bible_coverage"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "book_bible_coverage_owner_all" ON public."book_bible_coverage"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_bible_coverage_viewer_write" ON public."book_bible_coverage"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_loan_messages_owner" ON public."book_loan_messages"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_loans_delete" ON public."book_loans"
  USING ((SELECT public.app_is_owner()));

ALTER POLICY "book_loans_insert" ON public."book_loans"
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_loans_select" ON public."book_loans"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('library'::text))));

ALTER POLICY "book_loans_update" ON public."book_loans"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_metadata_proposals_owner_all" ON public."book_metadata_proposals"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_metadata_proposals_select" ON public."book_metadata_proposals"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "book_metadata_proposals_viewer_insert" ON public."book_metadata_proposals"
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_metadata_proposals_viewer_update" ON public."book_metadata_proposals"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_outline_sections_owner_all" ON public."book_outline_sections"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_outline_sections_select" ON public."book_outline_sections"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "book_outline_sections_viewer_insert" ON public."book_outline_sections"
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_outline_sections_viewer_update" ON public."book_outline_sections"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_passage_sections_owner_all" ON public."book_passage_sections"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_passage_sections_select" ON public."book_passage_sections"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "book_passage_sections_viewer_insert" ON public."book_passage_sections"
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_passage_sections_viewer_update" ON public."book_passage_sections"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_topics_owner_all" ON public."book_topics"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "book_topics_viewer_insert" ON public."book_topics"
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "book_topics_viewer_select" ON public."book_topics"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "book_topics_viewer_update" ON public."book_topics"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "books_owner_all" ON public."books"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "books_viewer_insert" ON public."books"
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "books_viewer_read_update" ON public."books"
  USING ((((SELECT public.app_module_access_level('library'::text)) = 'read'::text) AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = (SELECT auth.uid())) AND (p.role = 'viewer'::text) AND (p.deleted_at IS NULL))))))
  WITH CHECK ((((SELECT public.app_module_access_level('library'::text)) = 'read'::text) AND (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = (SELECT auth.uid())) AND (p.role = 'viewer'::text) AND (p.deleted_at IS NULL))))));

ALTER POLICY "books_viewer_select" ON public."books"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "books_viewer_update" ON public."books"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "client_rates_owner_all" ON public."client_rates"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "clients_owner_all" ON public."clients"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "contact_list_members_select" ON public."contact_list_members"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('contacts'::text))));

ALTER POLICY "contact_list_members_write" ON public."contact_list_members"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "contact_lists_select" ON public."contact_lists"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('contacts'::text))));

ALTER POLICY "contact_lists_write" ON public."contact_lists"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "contact_period_skips_select" ON public."contact_period_skips"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('contacts'::text))));

ALTER POLICY "contact_period_skips_write" ON public."contact_period_skips"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "contact_touches_select" ON public."contact_touches"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('contacts'::text))));

ALTER POLICY "contact_touches_write" ON public."contact_touches"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "contacts_select" ON public."contacts"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('contacts'::text))));

ALTER POLICY "contacts_write" ON public."contacts"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "courses_select" ON public."courses"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('classwork'::text))));

ALTER POLICY "courses_write" ON public."courses"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "email_template_bindings_owner" ON public."email_template_bindings"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "email_template_folders_owner" ON public."email_template_folders"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "email_templates_owner" ON public."email_templates"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "essay_authors_owner_all" ON public."essay_authors"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "essay_authors_viewer_select" ON public."essay_authors"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "essays_owner_all" ON public."essays"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "essays_viewer_select" ON public."essays"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "household_children_select" ON public."household_children"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('contacts'::text))));

ALTER POLICY "household_children_write" ON public."household_children"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "household_grade_changes_select" ON public."household_grade_changes"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('contacts'::text))));

ALTER POLICY "household_grade_changes_write" ON public."household_grade_changes"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "households_select" ON public."households"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('contacts'::text))));

ALTER POLICY "households_write" ON public."households"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "invoice_line_items_owner_all" ON public."invoice_line_items"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "invoices_owner_all" ON public."invoices"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "journal_article_authors_select" ON public."journal_article_authors"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "journal_article_authors_write" ON public."journal_article_authors"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "journal_articles_select" ON public."journal_articles"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "journal_articles_write" ON public."journal_articles"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "module_registry_select" ON public."module_registry"
  USING (((SELECT auth.uid()) IS NOT NULL));

ALTER POLICY "paper_passages_select" ON public."paper_passages"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "paper_passages_write" ON public."paper_passages"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "papers_select" ON public."papers"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "papers_write" ON public."papers"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "people_owner_all" ON public."people"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "people_select" ON public."people"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "people_viewer_write" ON public."people"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "postcard_designs_owner" ON public."postcard_designs"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "postcard_sends_owner" ON public."postcard_sends"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "profiles_owner_all" ON public."profiles"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "profiles_viewer_select" ON public."profiles"
  USING ((id = (SELECT auth.uid())));

ALTER POLICY "project_links_select" ON public."project_links"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('projects'::text))));

ALTER POLICY "project_links_write" ON public."project_links"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "project_task_series_select" ON public."project_task_series"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('projects'::text))));

ALTER POLICY "project_task_series_write" ON public."project_task_series"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "project_tasks_select" ON public."project_tasks"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('projects'::text))));

ALTER POLICY "project_tasks_write" ON public."project_tasks"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "project_updates_select" ON public."project_updates"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('projects'::text))));

ALTER POLICY "project_updates_write" ON public."project_updates"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "projects_select" ON public."projects"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('projects'::text))));

ALTER POLICY "projects_write" ON public."projects"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "publishers_owner_all" ON public."publishers"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "publishers_select" ON public."publishers"
  USING (((SELECT public.app_is_owner()) OR ((SELECT public.app_has_module_read('library'::text)) AND (deleted_at IS NULL))));

ALTER POLICY "publishers_viewer_insert" ON public."publishers"
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "publishers_viewer_update" ON public."publishers"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "resource_set_members_select" ON public."resource_set_members"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "resource_set_members_write" ON public."resource_set_members"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "resource_set_sections_select" ON public."resource_set_sections"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "resource_set_sections_write" ON public."resource_set_sections"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "resource_sets_select" ON public."resource_sets"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "resource_sets_write" ON public."resource_sets"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "scripture_references_owner_all" ON public."scripture_references"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "scripture_references_viewer_insert" ON public."scripture_references"
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "scripture_references_viewer_select" ON public."scripture_references"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "scripture_references_viewer_update" ON public."scripture_references"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "series_owner_all" ON public."series"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "series_select" ON public."series"
  USING ((SELECT public.app_has_module_read('library'::text)));

ALTER POLICY "series_viewer_write" ON public."series"
  USING ((SELECT public.app_is_viewer_writer('library'::text)))
  WITH CHECK ((SELECT public.app_is_viewer_writer('library'::text)));

ALTER POLICY "sermon_passages_select" ON public."sermon_passages"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('sermons'::text))));

ALTER POLICY "sermon_passages_write" ON public."sermon_passages"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "sermon_venues_select" ON public."sermon_venues"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('sermons'::text))));

ALTER POLICY "sermon_venues_write" ON public."sermon_venues"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "sermons_select" ON public."sermons"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('sermons'::text))));

ALTER POLICY "sermons_write" ON public."sermons"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "sports_games_select" ON public."sports_games"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('sports'::text))));

ALTER POLICY "sports_games_write" ON public."sports_games"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "sports_standings_select" ON public."sports_standings"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('sports'::text))));

ALTER POLICY "sports_standings_write" ON public."sports_standings"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "sports_teams_select" ON public."sports_teams"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('sports'::text))));

ALTER POLICY "sports_teams_write" ON public."sports_teams"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "study_notes_select" ON public."study_notes"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "study_notes_write" ON public."study_notes"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "study_research_groups_select" ON public."study_research_groups"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "study_research_groups_write" ON public."study_research_groups"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "study_sources_select" ON public."study_sources"
  USING (((SELECT public.app_is_owner()) OR (SELECT public.app_has_module_read('studies'::text))));

ALTER POLICY "study_sources_write" ON public."study_sources"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "time_entries_owner_all" ON public."time_entries"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "user_permissions_owner_all" ON public."user_permissions"
  USING ((SELECT public.app_is_owner()))
  WITH CHECK ((SELECT public.app_is_owner()));

ALTER POLICY "user_permissions_viewer_select" ON public."user_permissions"
  USING ((user_id = (SELECT auth.uid())));

ALTER POLICY "library_scripture_images_delete" ON storage."objects"
  USING (((bucket_id = 'library-scripture-images'::text) AND (SELECT public.app_is_owner())));

ALTER POLICY "library_scripture_images_insert" ON storage."objects"
  WITH CHECK (((bucket_id = 'library-scripture-images'::text) AND ((SELECT public.app_is_owner()) OR (SELECT public.app_is_viewer_writer('library'::text))) AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)));

ALTER POLICY "library_scripture_images_select" ON storage."objects"
  USING (((bucket_id = 'library-scripture-images'::text) AND (SELECT public.app_has_module_read('library'::text))));

ALTER POLICY "library_scripture_images_update" ON storage."objects"
  USING (((bucket_id = 'library-scripture-images'::text) AND (SELECT public.app_is_owner())))
  WITH CHECK (((bucket_id = 'library-scripture-images'::text) AND (SELECT public.app_is_owner())));

ALTER POLICY "postcard_artwork_delete" ON storage."objects"
  USING (((bucket_id = 'postcard-artwork'::text) AND (SELECT public.app_is_owner()) AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)));

ALTER POLICY "postcard_artwork_insert" ON storage."objects"
  WITH CHECK (((bucket_id = 'postcard-artwork'::text) AND (SELECT public.app_is_owner()) AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)));

ALTER POLICY "postcard_artwork_select" ON storage."objects"
  USING (((bucket_id = 'postcard-artwork'::text) AND (SELECT public.app_is_owner()) AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)));

ALTER POLICY "studies_audio_delete" ON storage."objects"
  USING (((bucket_id = 'studies-audio'::text) AND (SELECT public.app_is_owner()) AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)));

ALTER POLICY "studies_audio_insert" ON storage."objects"
  WITH CHECK (((bucket_id = 'studies-audio'::text) AND (SELECT public.app_is_owner()) AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)));

ALTER POLICY "studies_audio_select" ON storage."objects"
  USING (((bucket_id = 'studies-audio'::text) AND (SELECT public.app_is_owner()) AND ((storage.foldername(name))[1] = ((SELECT auth.uid()))::text)));
