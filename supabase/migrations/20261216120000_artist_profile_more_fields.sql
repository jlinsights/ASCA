-- 작가 본인 수정 칸 확대 — 아호(한글·한자), 일본어·중국어 소개, 수상·전시 경력, 프로필 사진.
--
-- 계약(20261025150000_artist_profile_revisions.sql 과 같다)
-- - 회원 수정은 apply_artist_profile_edit 로만 하고, 바뀐 칸만 전후 값으로 이력에 남는다.
-- - 사무국 되돌리기(revert_artist_profile_revision)도 같은 setter 를 쓰므로 새 칸도 되돌릴 수 있다.
-- - profile_image 는 앱의 사진 올리기 라우트만 넣는다(서버가 만든 Storage 공개 주소). 일반 저장 API 는
--   이 칸을 받지 않는다. 옛 사진 파일은 지우지 않아 되돌리면 옛 주소가 그대로 열린다.
-- - 공식 이름(name)·등급·공개 상태·회비·소유 계정은 여전히 받지 않는다.

BEGIN;

CREATE OR REPLACE FUNCTION public.set_artist_profile_fields(p_artist uuid, p_values jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  after_row jsonb;
BEGIN
  IF jsonb_typeof(p_values) <> 'object' OR EXISTS (
    SELECT 1 FROM jsonb_object_keys(p_values) AS k(key)
    WHERE k.key NOT IN (
      'name_en', 'bio', 'bio_en', 'bio_ja', 'bio_zh', 'birth_year', 'specialties',
      'art_name_ko', 'art_name_hanja', 'awards', 'exhibitions', 'profile_image'
    )
  ) THEN
    RAISE EXCEPTION 'unsupported profile field' USING ERRCODE = '22023';
  END IF;

  UPDATE public.artists AS a SET
    name_en = CASE WHEN p_values ? 'name_en' THEN p_values->>'name_en' ELSE a.name_en END,
    bio = CASE WHEN p_values ? 'bio' THEN p_values->>'bio' ELSE a.bio END,
    bio_en = CASE WHEN p_values ? 'bio_en' THEN p_values->>'bio_en' ELSE a.bio_en END,
    bio_ja = CASE WHEN p_values ? 'bio_ja' THEN p_values->>'bio_ja' ELSE a.bio_ja END,
    bio_zh = CASE WHEN p_values ? 'bio_zh' THEN p_values->>'bio_zh' ELSE a.bio_zh END,
    art_name_ko = CASE WHEN p_values ? 'art_name_ko'
      THEN p_values->>'art_name_ko' ELSE a.art_name_ko END,
    art_name_hanja = CASE WHEN p_values ? 'art_name_hanja'
      THEN p_values->>'art_name_hanja' ELSE a.art_name_hanja END,
    profile_image = CASE WHEN p_values ? 'profile_image'
      THEN p_values->>'profile_image' ELSE a.profile_image END,
    birth_year = CASE WHEN p_values ? 'birth_year'
      THEN (p_values->>'birth_year')::integer ELSE a.birth_year END,
    specialties = CASE
      WHEN NOT p_values ? 'specialties' THEN a.specialties
      WHEN jsonb_typeof(p_values->'specialties') = 'null' THEN NULL
      ELSE ARRAY(SELECT jsonb_array_elements_text(p_values->'specialties'))
    END,
    awards = CASE
      WHEN NOT p_values ? 'awards' THEN a.awards
      WHEN jsonb_typeof(p_values->'awards') = 'null' THEN NULL
      ELSE ARRAY(SELECT jsonb_array_elements_text(p_values->'awards'))
    END,
    exhibitions = CASE
      WHEN NOT p_values ? 'exhibitions' THEN a.exhibitions
      WHEN jsonb_typeof(p_values->'exhibitions') = 'null' THEN NULL
      ELSE ARRAY(SELECT jsonb_array_elements_text(p_values->'exhibitions'))
    END,
    updated_at = now()
  WHERE a.id = p_artist
  RETURNING to_jsonb(a.*) INTO after_row;
  RETURN after_row;
END;
$$;

-- CREATE OR REPLACE 는 기존 권한을 유지하지만, 함수만 다시 만드는 환경을 위해 다시 막는다
REVOKE ALL ON FUNCTION public.set_artist_profile_fields(uuid, jsonb) FROM PUBLIC, anon, authenticated;

COMMIT;
