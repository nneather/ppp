-- library_dec31_dntb_remove_cross_references
-- Approved by Parker on 2026-12-31 at 7:25 AM CT.
-- Soft-deletes the 34 leftover see-reference rows on the Dictionary of New Testament Background
-- (decision 394). Same pattern as softDeleteEssayAction: set essays.deleted_at only.
-- The 313 actual articles and all 12 Gold and Pearls candidates are unchanged.
-- Any target row that has acquired dependent data is skipped; no dependent rows are deleted.
-- Idempotent: already soft-deleted rows keep their original deleted_at.

DO $migration$
DECLARE
  targets uuid[];
  blocked uuid[] := ARRAY[]::uuid[];
  found_ids uuid[];
  pattern text;
  tbl record;
BEGIN
  PERFORM e.id
  FROM public.essays e
  JOIN (VALUES
  ('a5560e2e-2772-4812-b323-4849829a6648'::uuid, 'Abba Hilqiah'),
  ('75a9850e-0954-4aef-ad74-e8cd9913aa04'::uuid, 'Abraham'),
  ('b00170a8-3807-44ce-8b0f-05c5ebb79ac2'::uuid, 'Administration, Roman'),
  ('7032a9ef-6470-43d4-86d0-a721a9c6ba94'::uuid, 'Afterlife'),
  ('3b01d06a-1c7a-4c35-b127-b5b9d2f5a7c8'::uuid, 'Alchemy'),
  ('a63cabda-fd25-4429-9713-f8e51e00d509'::uuid, 'Amram, Visions of'),
  ('2c42e874-cb85-4352-bbcb-b7be87a0df9f'::uuid, 'Amulets'),
  ('d211507c-e5c1-43f2-af8a-63fe007e1b8d'::uuid, 'Ancestors'),
  ('95174558-0852-41fd-868d-4be871c02a81'::uuid, 'Angelic Liturgy'),
  ('b90de9a0-48ef-4a9a-950d-3ae6030589cf'::uuid, 'Antiochids'),
  ('7225bf3a-6ae2-4fa3-825e-a6b0c20b2f7b'::uuid, 'Antipas'),
  ('cf71375d-203c-4e6b-b816-5c14c5d2498f'::uuid, 'Apocryphon of Jeremiah'),
  ('b1c88bb2-7349-4828-be0b-088c57061698'::uuid, 'Apotheosis'),
  ('a331ebd5-6b09-4bf1-8ad5-3a7513e4a99b'::uuid, 'Aquila'),
  ('e5297c61-4268-4371-b1ba-b35b26b583f6'::uuid, 'Archelaus'),
  ('abeb0831-7acf-46fe-9318-46fe19ef4b21'::uuid, 'Army, Roman'),
  ('75457f29-a4bc-485a-bdce-d16cc6cc2fb2'::uuid, 'Artapanus'),
  ('876ce119-7548-4e2d-9783-0c22df14bfc3'::uuid, 'Assumption of Moses'),
  ('c1113e84-bc06-4e77-83e9-7072f07bfb88'::uuid, 'Astrology'),
  ('1e06e835-0925-4ebb-ba77-f3ce41a98c04'::uuid, 'Astrology, Jewish'),
  ('fd4f1781-25ad-4a3b-9c4a-8ccab71b2530'::uuid, 'Auxiliaries'),
  ('b3052df2-2702-4511-8624-2fda2c6efa77'::uuid, 'Babatha Archive'),
  ('1d7c7f8a-db6d-4c24-9eeb-cb11a6ec0166'::uuid, 'Bar Kokhba Letters'),
  ('4a4eaeeb-538d-4c8c-b0ea-d44aa8de841a'::uuid, 'Betrothal'),
  ('9a92aaa4-107d-48ae-8c5d-ef61654b3050'::uuid, 'Boethusians'),
  ('e57c192a-8e43-45f3-bbac-7a6d9daecea4'::uuid, 'Book Culture'),
  ('0cf3feb5-5074-45a0-8356-c93e1902f84c'::uuid, 'Book of Mysteries (4Q299-301 and 1Q27)'),
  ('6ef470d2-f875-48ad-aa76-6179a61c8a5e'::uuid, 'Brontologion'),
  ('a5462a05-924c-4893-a7a3-d7e7b8f6299e'::uuid, 'Caesar''s Household'),
  ('ad622fc1-b3b0-4baa-b060-91683e75a3d0'::uuid, 'Calendars, Roman'),
  ('852ce7b0-f81e-4170-bc2a-980af3bb5355'::uuid, 'Celibacy'),
  ('ee6d5c3d-51ef-4041-964d-d0dab843939e'::uuid, 'Census'),
  ('1eaa866a-1867-41e1-b094-f11986f2ac97'::uuid, 'Centurion'),
  ('9c408567-2d59-4c3b-b1be-933d971f7b87'::uuid, 'Childbearing')
  ) AS v(id, essay_title) ON e.id = v.id
  ORDER BY e.id
  FOR UPDATE OF e;

  SELECT array_agg(e.id ORDER BY e.id)
  INTO targets
  FROM public.essays e
  JOIN (VALUES
  ('a5560e2e-2772-4812-b323-4849829a6648'::uuid, 'Abba Hilqiah'),
  ('75a9850e-0954-4aef-ad74-e8cd9913aa04'::uuid, 'Abraham'),
  ('b00170a8-3807-44ce-8b0f-05c5ebb79ac2'::uuid, 'Administration, Roman'),
  ('7032a9ef-6470-43d4-86d0-a721a9c6ba94'::uuid, 'Afterlife'),
  ('3b01d06a-1c7a-4c35-b127-b5b9d2f5a7c8'::uuid, 'Alchemy'),
  ('a63cabda-fd25-4429-9713-f8e51e00d509'::uuid, 'Amram, Visions of'),
  ('2c42e874-cb85-4352-bbcb-b7be87a0df9f'::uuid, 'Amulets'),
  ('d211507c-e5c1-43f2-af8a-63fe007e1b8d'::uuid, 'Ancestors'),
  ('95174558-0852-41fd-868d-4be871c02a81'::uuid, 'Angelic Liturgy'),
  ('b90de9a0-48ef-4a9a-950d-3ae6030589cf'::uuid, 'Antiochids'),
  ('7225bf3a-6ae2-4fa3-825e-a6b0c20b2f7b'::uuid, 'Antipas'),
  ('cf71375d-203c-4e6b-b816-5c14c5d2498f'::uuid, 'Apocryphon of Jeremiah'),
  ('b1c88bb2-7349-4828-be0b-088c57061698'::uuid, 'Apotheosis'),
  ('a331ebd5-6b09-4bf1-8ad5-3a7513e4a99b'::uuid, 'Aquila'),
  ('e5297c61-4268-4371-b1ba-b35b26b583f6'::uuid, 'Archelaus'),
  ('abeb0831-7acf-46fe-9318-46fe19ef4b21'::uuid, 'Army, Roman'),
  ('75457f29-a4bc-485a-bdce-d16cc6cc2fb2'::uuid, 'Artapanus'),
  ('876ce119-7548-4e2d-9783-0c22df14bfc3'::uuid, 'Assumption of Moses'),
  ('c1113e84-bc06-4e77-83e9-7072f07bfb88'::uuid, 'Astrology'),
  ('1e06e835-0925-4ebb-ba77-f3ce41a98c04'::uuid, 'Astrology, Jewish'),
  ('fd4f1781-25ad-4a3b-9c4a-8ccab71b2530'::uuid, 'Auxiliaries'),
  ('b3052df2-2702-4511-8624-2fda2c6efa77'::uuid, 'Babatha Archive'),
  ('1d7c7f8a-db6d-4c24-9eeb-cb11a6ec0166'::uuid, 'Bar Kokhba Letters'),
  ('4a4eaeeb-538d-4c8c-b0ea-d44aa8de841a'::uuid, 'Betrothal'),
  ('9a92aaa4-107d-48ae-8c5d-ef61654b3050'::uuid, 'Boethusians'),
  ('e57c192a-8e43-45f3-bbac-7a6d9daecea4'::uuid, 'Book Culture'),
  ('0cf3feb5-5074-45a0-8356-c93e1902f84c'::uuid, 'Book of Mysteries (4Q299-301 and 1Q27)'),
  ('6ef470d2-f875-48ad-aa76-6179a61c8a5e'::uuid, 'Brontologion'),
  ('a5462a05-924c-4893-a7a3-d7e7b8f6299e'::uuid, 'Caesar''s Household'),
  ('ad622fc1-b3b0-4baa-b060-91683e75a3d0'::uuid, 'Calendars, Roman'),
  ('852ce7b0-f81e-4170-bc2a-980af3bb5355'::uuid, 'Celibacy'),
  ('ee6d5c3d-51ef-4041-964d-d0dab843939e'::uuid, 'Census'),
  ('1eaa866a-1867-41e1-b094-f11986f2ac97'::uuid, 'Centurion'),
  ('9c408567-2d59-4c3b-b1be-933d971f7b87'::uuid, 'Childbearing')
  ) AS v(id, essay_title) ON e.id = v.id AND e.essay_title = v.essay_title
  WHERE e.parent_book_id = 'abf8e1af-36ec-4076-a8a0-423fec13f1db'::uuid
    AND e.deleted_at IS NULL
    AND e.page_start IS NULL
    AND e.page_end IS NULL
    AND e.citation_guidance IS NULL
    AND e.citation_guidance_note IS NULL
    AND NOT coalesce(e.shelf_dismissed, false);

  IF targets IS NULL THEN
    RETURN;
  END IF;

  pattern := array_to_string(targets, '|');

  -- Check every public table and every table with a foreign key to essays,
  -- covering both declared foreign keys and references without one.
  -- audit_log holds the historical record of these rows and is preserved.
  FOR tbl IN
    SELECT DISTINCT c.oid, n.nspname, c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind IN ('r', 'p')
      AND (
        (n.nspname = 'public' AND c.relname <> 'audit_log')
        OR c.oid IN (
          SELECT fk.conrelid FROM pg_constraint fk
          WHERE fk.contype = 'f' AND fk.confrelid = 'public.essays'::regclass
        )
      )
  LOOP
    EXECUTE format(
      'WITH hits AS (
         SELECT to_jsonb(x.*)::text AS body
         FROM %I.%I x
         WHERE to_jsonb(x.*)::text ~ $2 %s
       )
       SELECT array_agg(DISTINCT t.id)
       FROM hits h JOIN unnest($1) AS t(id) ON position(t.id::text in h.body) > 0',
      tbl.nspname,
      tbl.relname,
      CASE WHEN tbl.oid = 'public.essays'::regclass THEN 'AND NOT (x.id = ANY ($1))' ELSE '' END
    )
    INTO found_ids
    USING targets, pattern;

    IF found_ids IS NOT NULL THEN
      blocked := blocked || found_ids;
      RAISE NOTICE 'Skipping essays because %.% references them: %', tbl.nspname, tbl.relname, found_ids;
    END IF;
  END LOOP;

  UPDATE public.essays e
  SET deleted_at = now()
  WHERE e.id = ANY (targets)
    AND NOT (e.id = ANY (blocked))
    AND e.parent_book_id = 'abf8e1af-36ec-4076-a8a0-423fec13f1db'::uuid
    AND e.deleted_at IS NULL;
END
$migration$;
