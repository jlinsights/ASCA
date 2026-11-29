-- Extend #141 without changing its immutable migration or rollback contract.
BEGIN;
CREATE OR REPLACE FUNCTION public.set_artist_profile_fields(p_artist uuid, p_values jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  after_row jsonb;
BEGIN
  IF jsonb_typeof(p_values) <> 'object' OR EXISTS (
    SELECT 1 FROM jsonb_object_keys(p_values) AS k(key)
    WHERE k.key NOT IN ('name', 'name_en', 'name_ja', 'name_zh', 'art_name_ko', 'art_name_hanja', 'bio', 'bio_en', 'birth_year', 'specialties', 'career_entries', 'social_links', 'profile_image', 'profile_image_path', 'artist_message', 'featured_artwork_id')
  ) THEN
    RAISE EXCEPTION 'unsupported profile field' USING ERRCODE = '22023';
  END IF;

  UPDATE public.artists AS a SET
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

CREATE FUNCTION public.apply_member_artist_profile_edit(
  p_artist uuid, p_account uuid, p_patch jsonb,
  p_expected_updated_at timestamptz, p_check_version boolean
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE current_version timestamptz;
BEGIN
  SELECT a.updated_at INTO current_version FROM public.artists a
    JOIN public.account_profiles p ON p.id = p_account AND p.disabled_at IS NULL
    JOIN auth.users u ON u.id = p.id AND u.email_confirmed_at IS NOT NULL
    WHERE a.id = p_artist AND a.claimed_by_user_id = p_account::text FOR UPDATE OF a;
  IF NOT FOUND THEN RAISE EXCEPTION 'artist is not linked' USING ERRCODE = 'P0002'; END IF;
  IF p_check_version IS NULL OR (p_check_version AND current_version IS DISTINCT FROM p_expected_updated_at)
    THEN RAISE EXCEPTION 'profile changed' USING ERRCODE = 'PT409'; END IF;
  IF p_patch ? 'profile_image_path' AND p_patch->>'profile_image_path' IS NOT NULL
    AND p_patch->>'profile_image_path' !~ ('^member-portraits/' || p_artist::text || '/[a-f0-9-]{36}\.webp$')
    THEN RAISE EXCEPTION 'invalid portrait path' USING ERRCODE = '22023'; END IF;
  IF p_patch ? 'profile_image' AND p_patch->>'profile_image' IS NOT NULL
    THEN RAISE EXCEPTION 'external portrait write forbidden' USING ERRCODE = '22023'; END IF;
  -- Reuse #141: owner recheck, update, exact before/after history are one transaction.
  RETURN public.apply_artist_profile_edit(p_artist, p_account, p_patch);
END;
$$;
REVOKE ALL ON FUNCTION public.apply_member_artist_profile_edit(uuid,uuid,jsonb,timestamptz,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_member_artist_profile_edit(uuid,uuid,jsonb,timestamptz,boolean) TO service_role;

COMMIT;
