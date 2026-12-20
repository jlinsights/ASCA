-- 작가 본인 작품 올리기 — 작가가 올린 작품은 사무국 검토 뒤에 공개된다.
--
-- 계약
-- - 작가 쓰기는 submit_/update_/withdraw_artist_artwork 로만 한다. 소유권(claimed_by_user_id)
--   확인·쓰기·검토 상태가 한 트랜잭션이다.
-- - 검토 중 그림은 비공개 버킷(archive-private)의 artwork-submissions/<작가 id>/ 아래에 둔다.
--   작품 행은 status 'pending_review'(돌려보내면 'draft')라 공개 RLS 가 보여 주지 않는다.
-- - 승인은 관리자만. 서버가 그림을 공개 버킷(artwork-images/<작품 id>/)으로 옮긴 뒤
--   approve_artwork_submission 이 주소를 바꾸고 'published' 로 공개한다.
-- - 공개된 작품은 작가가 고치거나 지우지 못한다(사무국에 요청).
-- - 공개(visibility='public') 작가만 올리고, 승인할 때도 공개 작가인지 다시 본다.
-- - 작가 한 명당 검토 중·돌려받은 작품은 20점까지.
--
-- SQLSTATE: P0002 연결된 작가·작품 없음, 55000 지금 상태에서 할 수 없음, 22023 값 오류,
--           42501 관리자 아님, AW001 작가 페이지 비공개, AW002 검토 대기 한도 초과

BEGIN;

CREATE TABLE public.artwork_submissions (
  artwork_id uuid PRIMARY KEY REFERENCES public.artworks(id) ON DELETE CASCADE,
  account_id uuid REFERENCES public.account_profiles(id) ON DELETE SET NULL,
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'returned', 'approved')),
  review_note text CHECK (review_note IS NULL OR char_length(review_note) BETWEEN 1 AND 1000),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES public.account_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.artwork_submissions IS
  '작가가 올린 작품의 검토 상태. 쓰기는 submit_/update_/withdraw_artist_artwork·approve_/return_artwork_submission 으로만.';

CREATE INDEX artwork_submissions_queue ON public.artwork_submissions (state, submitted_at);
CREATE TRIGGER update_artwork_submissions_updated_at BEFORE UPDATE ON public.artwork_submissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.artwork_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.artwork_submissions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.artwork_submissions TO service_role;

-- 그림 정보 { bucket, path, thumbnailPath, width, height } — 버킷과 경로 앞부분이 정해진 값일 때만
CREATE FUNCTION public.artwork_upload_image_ok(p_image jsonb, p_bucket text, p_prefix text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT coalesce(
    jsonb_typeof(p_image) = 'object'
    AND p_image->>'bucket' = p_bucket
    AND p_image->>'path' IS NOT NULL AND p_image->>'thumbnailPath' IS NOT NULL
    AND public.is_archive_path(p_image->>'path')
    AND public.is_archive_path(p_image->>'thumbnailPath')
    AND starts_with(p_image->>'path', p_prefix)
    AND starts_with(p_image->>'thumbnailPath', p_prefix)
    AND CASE WHEN jsonb_typeof(p_image->'width') = 'number'
      THEN (p_image->>'width')::numeric > 0 ELSE false END
    AND CASE WHEN jsonb_typeof(p_image->'height') = 'number'
      THEN (p_image->>'height')::numeric > 0 ELSE false END,
    false);
$$;

-- 작가가 적는 칸을 검사한다. 허용 밖 키·빈 제목·이상한 연도·크기는 22023.
CREATE FUNCTION public.artist_artwork_check_fields(p_fields jsonb)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  field text;
  max_length integer;
BEGIN
  IF jsonb_typeof(p_fields) IS DISTINCT FROM 'object' OR EXISTS (
    SELECT 1 FROM jsonb_object_keys(p_fields) AS k(key)
    WHERE k.key NOT IN ('title', 'title_hanja', 'title_en', 'style', 'year_created',
                        'width_cm', 'height_cm', 'description')
  ) THEN
    RAISE EXCEPTION 'unsupported artwork field' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(p_fields->'title') IS DISTINCT FROM 'string'
     OR coalesce(char_length(btrim(p_fields->>'title')), 0) NOT BETWEEN 1 AND 200 THEN
    RAISE EXCEPTION 'title required' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(p_fields->'year_created') IS DISTINCT FROM 'number' THEN
    RAISE EXCEPTION 'year required' USING ERRCODE = '22023';
  END IF;
  IF (p_fields->>'year_created')::numeric <> trunc((p_fields->>'year_created')::numeric)
     OR (p_fields->>'year_created')::numeric NOT BETWEEN 1000 AND 9999 THEN
    RAISE EXCEPTION 'year out of range' USING ERRCODE = '22023';
  END IF;
  FOREACH field IN ARRAY ARRAY['title_hanja', 'title_en', 'style', 'description'] LOOP
    max_length := CASE WHEN field = 'description' THEN 5000 ELSE 200 END;
    IF coalesce(jsonb_typeof(p_fields->field), 'null') NOT IN ('null', 'string')
       OR coalesce(char_length(p_fields->>field), 0) > max_length THEN
      RAISE EXCEPTION 'invalid %', field USING ERRCODE = '22023';
    END IF;
  END LOOP;
  FOREACH field IN ARRAY ARRAY['width_cm', 'height_cm'] LOOP
    IF coalesce(jsonb_typeof(p_fields->field), 'null') NOT IN ('null', 'number') THEN
      RAISE EXCEPTION 'invalid %', field USING ERRCODE = '22023';
    END IF;
    IF jsonb_typeof(p_fields->field) = 'number'
       AND (p_fields->>field)::numeric NOT BETWEEN 0.1 AND 10000 THEN
      RAISE EXCEPTION '% out of range', field USING ERRCODE = '22023';
    END IF;
  END LOOP;
END;
$$;

-- 빈 글은 null 로
CREATE FUNCTION public.artist_artwork_text(p_fields jsonb, p_key text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT nullif(btrim(p_fields->>p_key), '');
$$;

-- 연결된 작가 행을 잠그고 돌려준다. 연결이 없으면 P0002, 공개 작가가 아니면 AW001.
CREATE FUNCTION public.lock_owned_public_artist(p_account uuid, p_artist uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_visibility text;
BEGIN
  SELECT a.visibility INTO v_visibility FROM public.artists AS a
   WHERE a.id = p_artist AND a.claimed_by_user_id = p_account::text
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'artist is not linked to this account' USING ERRCODE = 'P0002';
  END IF;
  IF v_visibility <> 'public' THEN
    RAISE EXCEPTION 'artist page is not public' USING ERRCODE = 'AW001';
  END IF;
END;
$$;

-- 작가가 새 작품을 올린다 → 검토 중
CREATE FUNCTION public.submit_artist_artwork(
  p_account uuid, p_artist uuid, p_fields jsonb, p_image jsonb
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_id uuid;
  v_style text;
  v_width numeric;
  v_height numeric;
BEGIN
  PERFORM public.lock_owned_public_artist(p_account, p_artist);
  PERFORM public.artist_artwork_check_fields(p_fields);
  IF NOT public.artwork_upload_image_ok(
    p_image, 'archive-private', 'artwork-submissions/' || p_artist::text || '/'
  ) THEN
    RAISE EXCEPTION 'invalid image' USING ERRCODE = '22023';
  END IF;
  IF (
    SELECT count(*) FROM public.artwork_submissions AS s
      JOIN public.artworks AS w ON w.id = s.artwork_id
     WHERE w.artist_id = p_artist AND s.state IN ('pending', 'returned')
  ) >= 20 THEN
    RAISE EXCEPTION 'too many artworks waiting for review' USING ERRCODE = 'AW002';
  END IF;

  v_style := public.artist_artwork_text(p_fields, 'style');
  v_width := (p_fields->>'width_cm')::numeric;
  v_height := (p_fields->>'height_cm')::numeric;
  INSERT INTO public.artworks (
    artist_id, title, title_hanja, title_en, description, category, medium, style, tags,
    dimensions, width_cm, height_cm, year_created, images, status, created_by
  ) VALUES (
    p_artist,
    btrim(p_fields->>'title'),
    public.artist_artwork_text(p_fields, 'title_hanja'),
    public.artist_artwork_text(p_fields, 'title_en'),
    coalesce(public.artist_artwork_text(p_fields, 'description'), ''),
    CASE WHEN v_style = '문인화' THEN 'traditional-painting' ELSE 'calligraphy' END::public.artwork_category,
    coalesce(v_style, ''),
    v_style,
    CASE WHEN v_style IS NULL THEN '{}'::text[] ELSE ARRAY[v_style] END,
    CASE WHEN v_width IS NOT NULL AND v_height IS NOT NULL
      THEN jsonb_build_object('width', v_width, 'height', v_height, 'unit', 'cm')
      ELSE '{}'::jsonb END,
    v_width,
    v_height,
    (p_fields->>'year_created')::integer,
    jsonb_build_object('main', p_image),
    'pending_review',
    'artist'
  ) RETURNING id INTO v_id;

  INSERT INTO public.artwork_submissions (artwork_id, account_id) VALUES (v_id, p_account);
  RETURN v_id;
END;
$$;

-- 검토 중·돌려받은 작품을 고친다 → 다시 검토 중. 그림을 바꾸면 옛 그림 정보를 돌려준다(서버가 지운다).
CREATE FUNCTION public.update_artist_artwork(
  p_account uuid, p_artwork uuid, p_fields jsonb, p_image jsonb DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_artist uuid;
  v_state text;
  v_old jsonb;
  v_style text;
  v_width numeric;
  v_height numeric;
BEGIN
  SELECT w.artist_id INTO v_artist FROM public.artworks AS w
   WHERE w.id = p_artwork AND w.created_by = 'artist';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'artwork not found' USING ERRCODE = 'P0002';
  END IF;
  PERFORM public.lock_owned_public_artist(p_account, v_artist);
  SELECT s.state, w.images->'main' INTO v_state, v_old
    FROM public.artwork_submissions AS s JOIN public.artworks AS w ON w.id = s.artwork_id
   WHERE s.artwork_id = p_artwork
   FOR UPDATE;
  IF NOT FOUND OR v_state NOT IN ('pending', 'returned') THEN
    RAISE EXCEPTION 'artwork can no longer be edited' USING ERRCODE = '55000';
  END IF;
  PERFORM public.artist_artwork_check_fields(p_fields);
  IF p_image IS NOT NULL AND NOT public.artwork_upload_image_ok(
    p_image, 'archive-private', 'artwork-submissions/' || v_artist::text || '/'
  ) THEN
    RAISE EXCEPTION 'invalid image' USING ERRCODE = '22023';
  END IF;

  v_style := public.artist_artwork_text(p_fields, 'style');
  v_width := (p_fields->>'width_cm')::numeric;
  v_height := (p_fields->>'height_cm')::numeric;
  UPDATE public.artworks SET
    title = btrim(p_fields->>'title'),
    title_hanja = public.artist_artwork_text(p_fields, 'title_hanja'),
    title_en = public.artist_artwork_text(p_fields, 'title_en'),
    description = coalesce(public.artist_artwork_text(p_fields, 'description'), ''),
    category = CASE WHEN v_style = '문인화' THEN 'traditional-painting'
      ELSE 'calligraphy' END::public.artwork_category,
    medium = coalesce(v_style, ''),
    style = v_style,
    tags = CASE WHEN v_style IS NULL THEN '{}'::text[] ELSE ARRAY[v_style] END,
    dimensions = CASE WHEN v_width IS NOT NULL AND v_height IS NOT NULL
      THEN jsonb_build_object('width', v_width, 'height', v_height, 'unit', 'cm')
      ELSE '{}'::jsonb END,
    width_cm = v_width,
    height_cm = v_height,
    year_created = (p_fields->>'year_created')::integer,
    images = CASE WHEN p_image IS NULL THEN images ELSE jsonb_build_object('main', p_image) END,
    status = 'pending_review'
  WHERE id = p_artwork;

  UPDATE public.artwork_submissions SET
    state = 'pending', review_note = NULL, reviewed_at = NULL, reviewed_by = NULL,
    submitted_at = now()
  WHERE artwork_id = p_artwork;

  RETURN CASE WHEN p_image IS NULL THEN NULL ELSE v_old END;
END;
$$;

-- 검토 중·돌려받은 작품을 거둔다(작품 행을 지운다). 지울 그림 정보를 돌려준다.
CREATE FUNCTION public.withdraw_artist_artwork(p_account uuid, p_artwork uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_artist uuid;
  v_state text;
  v_old jsonb;
BEGIN
  SELECT w.artist_id INTO v_artist FROM public.artworks AS w
   WHERE w.id = p_artwork AND w.created_by = 'artist';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'artwork not found' USING ERRCODE = 'P0002';
  END IF;
  -- 거두기는 작가 페이지가 숨겨져 있어도 된다 — 연결만 본다
  PERFORM 1 FROM public.artists AS a
   WHERE a.id = v_artist AND a.claimed_by_user_id = p_account::text FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'artist is not linked to this account' USING ERRCODE = 'P0002';
  END IF;
  SELECT s.state, w.images->'main' INTO v_state, v_old
    FROM public.artwork_submissions AS s JOIN public.artworks AS w ON w.id = s.artwork_id
   WHERE s.artwork_id = p_artwork
   FOR UPDATE;
  IF NOT FOUND OR v_state NOT IN ('pending', 'returned') THEN
    RAISE EXCEPTION 'artwork can no longer be withdrawn' USING ERRCODE = '55000';
  END IF;
  DELETE FROM public.artworks WHERE id = p_artwork;
  RETURN v_old;
END;
$$;

-- 관리자: 돌려보내기(사유 필수) → 작가가 고쳐 다시 올릴 수 있다
CREATE FUNCTION public.return_artwork_submission(p_artwork uuid, p_admin uuid, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_state text;
BEGIN
  PERFORM public.assert_claim_reviewer(p_admin);
  IF char_length(btrim(coalesce(p_note, ''))) NOT BETWEEN 1 AND 1000 THEN
    RAISE EXCEPTION 'return note required' USING ERRCODE = '22023';
  END IF;
  SELECT s.state INTO v_state FROM public.artwork_submissions AS s
   WHERE s.artwork_id = p_artwork FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'submission not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_state <> 'pending' THEN
    RAISE EXCEPTION 'submission is not pending' USING ERRCODE = '55000';
  END IF;
  UPDATE public.artworks SET status = 'draft' WHERE id = p_artwork;
  UPDATE public.artwork_submissions SET
    state = 'returned', review_note = btrim(p_note), reviewed_at = now(), reviewed_by = p_admin
  WHERE artwork_id = p_artwork;
END;
$$;

-- 관리자: 승인 — 서버가 공개 버킷에 옮긴 그림 정보로 바꾸고 공개한다. 옛(비공개) 그림 정보를 돌려준다.
CREATE FUNCTION public.approve_artwork_submission(p_artwork uuid, p_admin uuid, p_image jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_state text;
  v_artist uuid;
  v_visibility text;
  v_old jsonb;
BEGIN
  PERFORM public.assert_claim_reviewer(p_admin);
  SELECT s.state, w.artist_id, w.images->'main' INTO v_state, v_artist, v_old
    FROM public.artwork_submissions AS s JOIN public.artworks AS w ON w.id = s.artwork_id
   WHERE s.artwork_id = p_artwork
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'submission not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_state <> 'pending' THEN
    RAISE EXCEPTION 'submission is not pending' USING ERRCODE = '55000';
  END IF;
  SELECT a.visibility INTO v_visibility FROM public.artists AS a WHERE a.id = v_artist FOR UPDATE;
  IF v_visibility IS DISTINCT FROM 'public' THEN
    RAISE EXCEPTION 'artist page is not public' USING ERRCODE = 'AW001';
  END IF;
  IF NOT public.artwork_upload_image_ok(p_image, 'artwork-images', p_artwork::text || '/') THEN
    RAISE EXCEPTION 'invalid image' USING ERRCODE = '22023';
  END IF;

  UPDATE public.artworks SET images = jsonb_build_object('main', p_image), status = 'published'
   WHERE id = p_artwork;
  UPDATE public.artwork_submissions SET
    state = 'approved', reviewed_at = now(), reviewed_by = p_admin
  WHERE artwork_id = p_artwork;
  RETURN v_old;
END;
$$;

REVOKE ALL ON FUNCTION public.artwork_upload_image_ok(jsonb, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.artist_artwork_check_fields(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.artist_artwork_text(jsonb, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.lock_owned_public_artist(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_artist_artwork(uuid, uuid, jsonb, jsonb)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_artist_artwork(uuid, uuid, jsonb, jsonb)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.withdraw_artist_artwork(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.return_artwork_submission(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.approve_artwork_submission(uuid, uuid, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_artist_artwork(uuid, uuid, jsonb, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.update_artist_artwork(uuid, uuid, jsonb, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.withdraw_artist_artwork(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.return_artwork_submission(uuid, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.approve_artwork_submission(uuid, uuid, jsonb) TO service_role;

COMMIT;
