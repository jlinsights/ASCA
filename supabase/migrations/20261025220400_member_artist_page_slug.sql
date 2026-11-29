-- Self-service address changes retain old links. No artist names or address lists are seeded.
BEGIN;

CREATE FUNCTION public.guard_artist_page_slug()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.slug IS NOT DISTINCT FROM OLD.slug THEN RETURN NEW; END IF;
  IF NEW.slug IS NOT NULL AND (
    char_length(NEW.slug) NOT BETWEEN 3 AND 60
    OR NEW.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    OR NEW.slug IN ('admin','api','new','edit','me','profile','sign-in','sign-up')
    OR NEW.slug ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$'
  ) THEN RAISE EXCEPTION 'invalid artist address' USING ERRCODE = '22023'; END IF;
  -- One namespace includes current addresses AND retained aliases, including hidden artists.
  -- Serialize contenders without returning another artist's identity to the caller.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('asca-artist-slug:' || coalesce(NEW.slug,''), 0));
  IF NEW.slug IS NOT NULL AND EXISTS (SELECT 1 FROM public.artists a WHERE a.id <> NEW.id
    AND (a.slug = NEW.slug OR NEW.slug = ANY(a.slug_aliases)))
    THEN RAISE EXCEPTION 'artist address is already used' USING ERRCODE = '23505'; END IF;
  IF TG_OP = 'UPDATE' AND OLD.slug IS NOT NULL THEN
    NEW.slug_aliases := ARRAY(SELECT DISTINCT address FROM unnest(OLD.slug_aliases || ARRAY[OLD.slug]) address WHERE address IS DISTINCT FROM NEW.slug);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_artist_page_slug() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER artists_guard_page_slug BEFORE INSERT OR UPDATE OF slug ON public.artists
  FOR EACH ROW EXECUTE FUNCTION public.guard_artist_page_slug();

CREATE OR REPLACE FUNCTION public.set_artist_profile_fields(p_artist uuid, p_values jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  after_row jsonb;
BEGIN
  IF jsonb_typeof(p_values) <> 'object' OR EXISTS (
    SELECT 1 FROM jsonb_object_keys(p_values) AS k(key)
    WHERE k.key NOT IN ('slug', 'name', 'name_en', 'name_ja', 'name_zh', 'art_name_ko', 'art_name_hanja', 'bio', 'bio_en', 'birth_year', 'specialties', 'career_entries', 'social_links', 'profile_image', 'profile_image_path', 'artist_message', 'featured_artwork_id')
  ) THEN
    RAISE EXCEPTION 'unsupported profile field' USING ERRCODE = '22023';
  END IF;

  UPDATE public.artists AS a SET
    slug = CASE WHEN p_values ? 'slug' THEN p_values->>'slug' ELSE a.slug END,
    name = CASE WHEN p_values ? 'name' THEN p_values->>'name' ELSE a.name END,
    name_ja = CASE WHEN p_values ? 'name_ja' THEN p_values->>'name_ja' ELSE a.name_ja END,
    name_zh = CASE WHEN p_values ? 'name_zh' THEN p_values->>'name_zh' ELSE a.name_zh END,
    art_name_ko = CASE WHEN p_values ? 'art_name_ko' THEN p_values->>'art_name_ko' ELSE a.art_name_ko END,
    art_name_hanja = CASE WHEN p_values ? 'art_name_hanja' THEN p_values->>'art_name_hanja' ELSE a.art_name_hanja END,
    career_entries = CASE WHEN p_values ? 'career_entries' THEN NULLIF(p_values->'career_entries', 'null'::jsonb) ELSE a.career_entries END,
    social_links = CASE WHEN p_values ? 'social_links' THEN p_values->'social_links' ELSE a.social_links END,
    artist_message = CASE WHEN p_values ? 'artist_message' THEN p_values->>'artist_message' ELSE a.artist_message END,
    featured_artwork_id = CASE WHEN p_values ? 'featured_artwork_id' THEN (p_values->>'featured_artwork_id')::uuid ELSE a.featured_artwork_id END,
    profile_image = CASE WHEN p_values ? 'profile_image' THEN p_values->>'profile_image' ELSE a.profile_image END,
    profile_image_path = CASE WHEN p_values ? 'profile_image_path' THEN p_values->>'profile_image_path' ELSE a.profile_image_path END,
    name_en = CASE WHEN p_values ? 'name_en' THEN p_values->>'name_en' ELSE a.name_en END,
    bio = CASE WHEN p_values ? 'bio' THEN p_values->>'bio' ELSE a.bio END,
    bio_en = CASE WHEN p_values ? 'bio_en' THEN p_values->>'bio_en' ELSE a.bio_en END,
    birth_year = CASE WHEN p_values ? 'birth_year'
      THEN (p_values->>'birth_year')::integer ELSE a.birth_year END,
    specialties = CASE
      WHEN NOT p_values ? 'specialties' THEN a.specialties
      WHEN jsonb_typeof(p_values->'specialties') = 'null' THEN NULL
      ELSE ARRAY(SELECT jsonb_array_elements_text(p_values->'specialties'))
    END,
    updated_at = now()
  WHERE a.id = p_artist
  RETURNING to_jsonb(a.*) INTO after_row;
  RETURN after_row;
END;
$$;
COMMIT;
