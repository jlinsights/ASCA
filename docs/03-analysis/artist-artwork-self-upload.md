# 작가 본인 작품 올리기

2026-12-20. 계정이 작가 페이지와 연결된 작가가 자기 작품을 직접 올리는 기능의
계약이다. 프로필 저장·사진 올리기는 `artist-profile-self-service.md` 를 본다.

## 정책 (기본값)

- **사무국 검토 뒤 공개한다.** 작가가 올린 작품은 `artworks.status` 가
  `pending_review` 로 남아 공개 RLS(`status = 'published'`)에 걸리지 않는다.
  관리자가 승인하면 `published` 가 된다. 돌려보내면 `draft` 가 되고 사유가
  작가에게 보인다.
- **공개(`visibility='public'`) 작가만 올린다.** 사진 올리기와 같은 규칙이다.
  승인할 때도 작가 페이지가 공개인지 다시 본다(그사이 숨겨졌으면 승인하지
  않는다).
- **공개된 작품은 작가가 고치거나 지우지 못한다.** 사무국에 요청한다. 검토 중·
  돌려받은 작품만 고치거나 거둘 수 있다. 고치면 다시 검토 중이 된다.
- 작가 한 명당 검토 중·돌려받은 작품은 **20점까지**다.
- 사무국이 넣고 아직 공개하지 않은 작품(`draft`·`created_by='admin'`)은 작가
  화면에 보이지 않는다.
- 작가에게 따로 알림 메일은 보내지 않는다. 작가는 `/profile/artworks` 에서
  상태를 본다.

## 데이터

- 작품 행은 기존 `artworks` 를 쓴다(`created_by='artist'`). 서체는 기존 기록처럼
  `medium`·`style`·`tags` 에 같은 이름으로 넣는다. `문인화` 는
  `category='traditional-painting'`, 나머지는 `calligraphy`. 크기는
  `width_cm`·`height_cm` 와 `dimensions {width,height,unit:'cm'}` 둘 다
  채운다(작품 상세 화면이 `dimensions` 를 읽는다).
- 검토 상태는 새 표 `artwork_submissions`(service_role 전용) — 올린 계정,
  `pending`·`returned`·`approved`, 돌려보낸 사유, 검토한 관리자·시각.
- 쓰기는 DB 함수로만 한다. 소유권(`claimed_by_user_id = 계정 UUID`) 확인·쓰기·
  검토 상태가 한 트랜잭션이다: `submit_artist_artwork`, `update_artist_artwork`,
  `withdraw_artist_artwork`(작가), `return_artwork_submission`,
  `approve_artwork_submission`(관리자 — `assert_claim_reviewer`).
- SQLSTATE: `P0002` 연결 없음, `55000` 지금 상태에서 못 함, `22023` 값 오류,
  `42501` 관리자 아님, `AW001` 작가 페이지 비공개, `AW002` 20점 한도.
  `lib/artworks/self-upload.ts` 의 `artworkSubmissionFailure` 가 HTTP 로 바꾼다.

## 그림

- 브라우저가 긴 변 2400px 로 줄여 보내고(요청 한도 4MB), 서버가 sharp 로 다시
  인코딩한다: 원본 긴 변 2400px webp(3MB 이하), 썸네일 긴 변 1024px. 위치·기기
  메타데이터를 지우고 카메라 방향만 반영한다. JPG·PNG·WebP 만 받는다.
- 검토 중 그림은 **비공개 버킷** `archive-private` 의
  `artwork-submissions/<작가 id>/<실행 id>/web.webp·thumb.webp` 에 둔다. 작가·
  관리자 화면은 10분짜리 서명 주소로만 본다. DB 함수가 버킷과 경로 앞부분을 다시
  확인한다.
- 승인하면 서버가 두 파일을 공개 버킷 `artwork-images` 의 `<작품 id>/<실행 id>/`
  로 복사한 뒤 `approve_artwork_submission` 이 `images.main` 을 바꾸고 공개한다.
  DB 가 거절하면 방금 복사한 공개 파일을 지운다. 성공하면 비공개 원본을 지운다.
- 그림을 바꾸거나 작품을 거두면 이전 비공개 그림을 지운다. DB 가 오류 코드 없이
  실패하면(응답만 잃은 경우) 저장됐을 수 있어 파일을 지우지 않는다.

## API

- `GET·POST /api/profile/artists/[id]/artworks` — 목록, 새로 올리기(multipart
  `data` JSON 글 + `file`).
- `PATCH·DELETE /api/profile/artists/[id]/artworks/[artworkId]` — 고치기(그림은
  바꿀 때만 `file`), 거두기.
- 작가 라우트는 프로필 라우트와 같은 소유권 확인(`profileOwner`)·Origin 검사를
  한다. 그림 올리기는 계정당 시간 15회·하루 40회, 글만 고치기·거두기는 분당
  30회.
- `GET /api/admin/artwork-submissions` — 검토 대기(먼저 올린 순 100점, 올린 계정
  이메일 포함). `POST /api/admin/artwork-submissions/[id]` —
  `{action:'approve'}` 또는 `{action:'return', note}`. 관리자(MFA `aal2`)만.

## 적용

- 마이그레이션 `20261220120000_artist_artwork_submissions.sql` 은 **백업 후
  따로** 적용한다. 표·함수만 더하며 기존 행은 바꾸지 않는다.
- 실제 역할·함수 검사는 CI `archive-db` 의
  `scripts/test-artwork-submissions.mjs` 가 로컬 Supabase 로 한다.
- 옛 `/archive/submit`(`artwork_images` 표)은 이 흐름과 별개이며 운영에서 쓰인
  적이 없다(2026-12-20 `artwork_images` 0행).
