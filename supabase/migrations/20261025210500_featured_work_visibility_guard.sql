-- A later work review must not block unrelated profile edits or leave a stale pin.
BEGIN;
CREATE OR REPLACE FUNCTION public.validate_artist_featured_work()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.featured_artwork_id IS NOT DISTINCT FROM OLD.featured_artwork_id THEN RETURN NEW; END IF;
  IF NEW.featured_artwork_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.artworks w WHERE w.id = NEW.featured_artwork_id
      AND w.artist_id = NEW.id AND w.status = 'published'
  ) THEN RAISE EXCEPTION 'Featured work must be a published work of this artist' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END;
$$;
CREATE FUNCTION public.clear_unavailable_featured_work()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.artists SET featured_artwork_id = NULL, updated_at = now()
    WHERE featured_artwork_id = NEW.id
      AND (NEW.status IS DISTINCT FROM 'published' OR id <> NEW.artist_id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.clear_unavailable_featured_work() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER artworks_clear_unavailable_featured AFTER UPDATE OF status, artist_id
  ON public.artworks FOR EACH ROW EXECUTE FUNCTION public.clear_unavailable_featured_work();
COMMIT;
