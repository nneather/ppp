-- library_dec31_people_suffix_moves (decision 406)
-- Move generational suffixes stored inside people.last_name into people.suffix,
-- matching the existing convention ("Jr.", "III").
-- Short author displays omitted people.suffix; include it so full names stay unchanged.
-- Idempotent. No people are merged or deleted.

CREATE OR REPLACE FUNCTION public.library_compute_author_display(p_book_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH ranked AS (
    SELECT
      ba.sort_order,
      ba.role,
      trim(
        concat_ws(
          ' ',
          nullif(trim(p.first_name), ''),
          CASE
            WHEN nullif(trim(p.middle_name), '') IS NOT NULL THEN left(trim(p.middle_name), 1) || '.'
            ELSE NULL
          END,
          p.last_name,
          nullif(trim(p.suffix), '')
        )
      ) AS label
    FROM book_authors ba
    INNER JOIN people p ON p.id = ba.person_id AND p.deleted_at IS NULL
    WHERE ba.book_id = p_book_id
  ),
  author_line AS (
    SELECT string_agg(label, ', ' ORDER BY sort_order) AS lbl
    FROM ranked
    WHERE role = 'author' AND label IS NOT NULL AND label <> ''
  ),
  editor_agg AS (
    SELECT string_agg(label, ', ' ORDER BY sort_order) AS lbl, count(*)::int AS n
    FROM ranked
    WHERE role = 'editor' AND label IS NOT NULL AND label <> ''
  )
  SELECT coalesce(
    (SELECT lbl FROM author_line),
    (
      SELECT CASE
        WHEN n = 1 THEN lbl || ' (ed)'
        ELSE lbl || ' (eds)'
      END
      FROM editor_agg
      WHERE lbl IS NOT NULL
    ),
    NULL
  );
$function$;

UPDATE public.people p
SET last_name = v.new_last, suffix = v.suffix, updated_at = now()
FROM (VALUES
	('190682ee-cc1c-494b-94be-200dc90152d3'::uuid, 'Witherington III', 'Witherington', 'III'),
	('f0126718-9ea1-4bbf-9aa2-2b46d5993c29'::uuid, 'Ince Jr.', 'Ince', 'Jr.'),
	('06b7b493-1a02-4611-8aff-48a2dce029d1'::uuid, 'Smith Jr.', 'Smith', 'Jr.'),
	('ae71d717-1a3a-4861-9def-6f1bc2407ebc'::uuid, 'Robert III', 'Robert', 'III')
) AS v(id, old_last, new_last, suffix)
WHERE p.id = v.id
	AND p.deleted_at IS NULL
	AND p.last_name = v.old_last
	AND (p.suffix IS NULL OR p.suffix = '');

-- Refresh cached book author lines for every book linked to a person with a suffix,
-- only where the cached value differs.
DO $refresh$
DECLARE
	bid uuid;
BEGIN
	FOR bid IN
		SELECT DISTINCT b.id
		FROM public.books b
		JOIN public.book_authors ba ON ba.book_id = b.id
		JOIN public.people p ON p.id = ba.person_id
		WHERE b.deleted_at IS NULL
			AND p.deleted_at IS NULL
			AND nullif(trim(p.suffix), '') IS NOT NULL
			AND b.author_display IS DISTINCT FROM public.library_compute_author_display(b.id)
	LOOP
		PERFORM public.library_refresh_book_list_denorm(bid);
	END LOOP;
END
$refresh$;
