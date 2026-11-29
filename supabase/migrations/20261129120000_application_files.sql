-- 온라인 신청서(추천·초대작가 신청, 위원 위촉 지원) — 첨부 PDF 비공개 버킷과 신청함 쓰기 경로 추가.
--
-- 계약
-- - 파일은 비공개 버킷(application-files)에 있다. 공개 URL 이 없고, anon·authenticated 역할에
--   storage.objects 정책을 두지 않는다. 신청인은 서버(/api/applications/upload)가 발급한
--   일회용 업로드 토큰으로만 올린다. 경로는 서버가 정한 applications/<UUID>.pdf 다.
-- - 버킷이 PDF·10MB 를 다시 막는다(서버 검사와 별개).
-- - 사무국은 접수 메일의 기간 한정 다운로드 링크로 받는다(서버가 service_role 로 서명).
-- - 신청함(artist_applications)의 쓰기 경로에 온라인 신청서(/api/applications/recommended,
--   tally_form_id='asca-web', 접수 번호 'web…')를 더한다. 옮기는 칸은 Tally 와 같은 허용 목록이다.

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('application-files', 'application-files', false, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

COMMENT ON TABLE public.artist_applications IS
  '추천·초대작가 신청 접수함(허용 칸만). 쓰기는 Tally 웹훅·온라인 신청서(asca-web)·관리자 라우트(service_role)만.';

COMMIT;
