-- Sports teams: skip no-op updates so audit_log stops filling with identical rows.
--
-- The daily standings sync upserts all ~825 teams. When nothing changed, the
-- upsert still ran an UPDATE: set_updated_at() bumped updated_at and
-- write_audit_log() stored a full before/after copy (75,563 of 75,595 team
-- UPDATE audit rows, ~59 MB, differ only by updated_at).
--
-- This BEFORE UPDATE trigger returns NULL (= skip the row write) when the new
-- row equals the old row apart from updated_at. Returning NULL means no row
-- version, no updated_at bump and no AFTER trigger, so no audit row.
-- Real changes (including is_followed toggles and soft-delete changes) pass through.
-- Additive: no existing data or history is touched.
-- Trigger name sorts before trg_sports_teams_updated_at so it fires first.
-- See docs/decisions/365-sports-skip-noop-writes.md.

CREATE OR REPLACE FUNCTION public.skip_noop_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
	IF (to_jsonb(NEW) - 'updated_at') = (to_jsonb(OLD) - 'updated_at') THEN
		RETURN NULL;
	END IF;
	RETURN NEW;
END;
$$;

-- Trigger-only function; keep it out of the /rest/v1/rpc surface.
REVOKE EXECUTE ON FUNCTION public.skip_noop_update() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_sports_teams_skip_noop
	BEFORE UPDATE ON public.sports_teams
	FOR EACH ROW
	EXECUTE FUNCTION public.skip_noop_update();
