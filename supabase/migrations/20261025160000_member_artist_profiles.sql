-- Additive profile fields. Apply individually after an operator backup, before deployment.
-- Rollback: first roll back application reads, then drop the two new columns and policies.
-- Never replay historical migrations against the production project.
BEGIN;
ALTER TABLE public.artists
  ADD COLUMN career_entries jsonb,
  ADD COLUMN social_links jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE FUNCTION public.valid_artist_career(value jsonb)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE entry jsonb;
BEGIN
  IF value IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(value) <> 'array' OR jsonb_array_length(value) > 50 THEN RETURN false; END IF;
  FOR entry IN SELECT jsonb_array_elements(value) LOOP
    IF jsonb_typeof(entry) <> 'object' OR NOT (entry ?& ARRAY['year','text'])
      OR (entry - 'year' - 'text') <> '{}'::jsonb
      OR jsonb_typeof(entry->'text') <> 'string'
      OR char_length(btrim(entry->>'text')) NOT BETWEEN 1 AND 500 THEN RETURN false; END IF;
    IF entry->'year' <> 'null'::jsonb AND (
      jsonb_typeof(entry->'year') <> 'number' OR (entry->>'year') !~ '^[12][0-9]{3}$'
    ) THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.valid_artist_career(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.valid_artist_career(jsonb) TO anon, authenticated, service_role;
ALTER TABLE public.artists ADD CONSTRAINT artists_career_entries_valid CHECK (public.valid_artist_career(career_entries));
ALTER TABLE public.artists ADD CONSTRAINT artists_social_links_object CHECK (
  jsonb_typeof(social_links) = 'object'
  AND (social_links - ARRAY['instagram','youtube','facebook','naver','website']) = '{}'::jsonb
  AND octet_length(social_links::text) <= 3000
);

-- Public projections are column-granted. Ownership and dues remain private.
GRANT SELECT (career_entries, social_links, profile_image_path) ON public.artists TO anon, authenticated;
-- Do not grant artist UPDATE: member writes go through the Origin/auth/owner-checked server.
-- Existing artists RLS still restricts anonymous reads to visibility='public'.

-- A restrictive guard prevents unrelated permissive Storage policies from exposing portraits.
CREATE POLICY member_portraits_read_guard ON storage.objects AS RESTRICTIVE
  FOR SELECT TO anon, authenticated USING (
    bucket_id <> 'artist-profile-images' OR (
      storage.operation() IN ('storage.object.get_authenticated', 'object.get_authenticated')
      AND EXISTS (SELECT 1 FROM public.artists a WHERE a.visibility = 'public'
        AND a.profile_image_path = storage.objects.name
        AND storage.objects.name LIKE 'member-portraits/' || a.id::text || '/%')
    )
  );
CREATE POLICY member_portraits_public_read ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'artist-profile-images');
CREATE POLICY member_portraits_insert_guard ON storage.objects AS RESTRICTIVE
  FOR INSERT TO anon, authenticated WITH CHECK (bucket_id <> 'artist-profile-images');
CREATE POLICY member_portraits_update_guard ON storage.objects AS RESTRICTIVE
  FOR UPDATE TO anon, authenticated USING (bucket_id <> 'artist-profile-images') WITH CHECK (bucket_id <> 'artist-profile-images');
CREATE POLICY member_portraits_delete_guard ON storage.objects AS RESTRICTIVE
  FOR DELETE TO anon, authenticated USING (bucket_id <> 'artist-profile-images');
COMMIT;
