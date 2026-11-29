-- Additive expansion: a pinned artist message and one already-published own work.
-- Roll back application reads before dropping these columns in a forward migration.
BEGIN;
ALTER TABLE public.artists
  ADD COLUMN artist_message text,
  ADD COLUMN featured_artwork_id uuid REFERENCES public.artworks(id) ON DELETE SET NULL,
  ADD CONSTRAINT artists_message_length CHECK (char_length(artist_message) <= 1000);
GRANT SELECT (artist_message, featured_artwork_id) ON public.artists TO anon, authenticated;

CREATE FUNCTION public.validate_artist_featured_work()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.featured_artwork_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.artworks w WHERE w.id = NEW.featured_artwork_id
      AND w.artist_id = NEW.id AND w.status = 'published'
  ) THEN RAISE EXCEPTION 'Featured work must be a published work of this artist' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_artist_featured_work() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER artists_validate_featured_work BEFORE INSERT OR UPDATE OF featured_artwork_id
  ON public.artists FOR EACH ROW EXECUTE FUNCTION public.validate_artist_featured_work();
COMMIT;
