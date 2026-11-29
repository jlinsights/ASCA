-- 온라인 신청서(추천·초대작가 신청, 위원 위촉 지원) — 첨부 PDF 비공개 버킷과 신청함 쓰기 경로 추가.
--
-- 계약
-- - 파일은 비공개 버킷(application-files)에 있다. 공개 URL 이 없고, anon·authenticated 역할에
--   storage.objects 정책을 두지 않는다. 신청인은 서버(/api/applications/upload)가 발급한
--   일회용 업로드 토큰으로만 올린다. 경로는 서버가 정한 applications/<UUID>.pdf 다.
-- - 버킷이 PDF·10MB 를 다시 막는다(서버 검사와 별개).
-- - 접수되면 서버가 파일을 received/<접수 번호>.pdf 로 옮긴다(web… 추천·초대작가, cm… 위원).
--   applications/ 에 하루 넘게 남은 파일은 접수되지 않은 것이라 매일 크론(/api/cron/application-files)이
--   지운다(개인정보가 쌓이지 않게).
-- - 사무국은 접수 메일의 기간 한정 다운로드 링크로 받는다(서버가 service_role 로 서명).
-- - 신청함(artist_applications)의 쓰기 경로에 온라인 신청서(/api/applications/recommended,
--   tally_form_id='asca-web', 접수 번호 'web…')를 더한다. 옮기는 칸은 Tally 와 같은 허용 목록이다.
-- - attachment_path: 온라인 신청서 포트폴리오의 버킷 경로. 메일의 다운로드 링크(30일)가 지나도
--   사무국이 접수 번호로 파일을 찾아 새 링크를 만들 수 있게 남긴다. Tally 접수는 비워 둔다.
--   앱이 이 칸을 쓰므로 이 마이그레이션을 배포보다 먼저 적용한다.

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('application-files', 'application-files', false, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.artist_applications
  ADD COLUMN IF NOT EXISTS attachment_path text
  CHECK (attachment_path IS NULL OR attachment_path ~ '^received/web[A-Za-z0-9]{20}\.pdf$');

COMMENT ON COLUMN public.artist_applications.attachment_path IS
  '온라인 신청서 첨부 PDF 의 비공개 버킷(application-files) 경로. Tally 접수는 NULL.';

COMMENT ON TABLE public.artist_applications IS
  '추천·초대작가 신청 접수함(허용 칸만). 쓰기는 Tally 웹훅·온라인 신청서(asca-web)·관리자 라우트(service_role)만.';

COMMIT;
