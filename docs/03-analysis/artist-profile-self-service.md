# 내 작가 공간 — 프로필·대표 작품·작가 메시지

2026-10-25. 회원 프로필 확장 구현 계약이다. 운영 적용 여부는 PR의 배포 기록을
별도로 확인한다.

## 계정과 권한

`artists.claimed_by_user_id`는 `auth.users.id` UUID의 문자열(text)이다. 작가
UUID와 구분한다. #139의 연결 요청·관리자 승인 절차를 그대로 사용한다. 가입이나
프로필 저장으로 작가 연결을 만들지 않는다.

`GET/PATCH /api/profile/artists/[id]`는 `getAccount()`와
`account.artistIds.includes(id)`를 검사한다. 본인 편집 경로에서 관리자의 소유권
우회는 없다. 서비스 역할 조회·쓰기에도 `id` 및 `claimed_by_user_id = account.id`
조건을 건다. 일반 DB 클라이언트에는 artists UPDATE 권한을 주지 않으며, 기존
RLS와 열 단위 권한을 유지한다. 비공개 본인 작가는 인증된 편집 API로만 조회한다.

PATCH 순서는 Origin 검사 → 로그인 → 연결 확인 → 크기 제한·입력 검증 → 저장이다.
`checkOrigin`과 Vercel 별칭 허용 목록은 유지한다. `.strict()` 화이트리스트 외
키는 전체 요청을 거부한다. 회원 등급·회비·visibility·소유권은 편집 불가다.
slug는 본인의 주소만 변경할 수 있다. 회비·소유권 열을 anon/authenticated에
SELECT grant하지 않는다. 감사 기록에는 Supabase 계정 ID, 작가 ID와 변경 열
이름만 남기며 입력 원문을 남기지 않는다.

#141의 수정 이력을 유지한다. `apply_member_artist_profile_edit`가 행
잠금·소유권· 현재 계정 상태·화면 버전을 확인하고, 같은 트랜잭션에서
`apply_artist_profile_edit`로 수정 전후 값을 기록한다. 관리자 되돌리기는 확장한
필드에도 적용한다. 주소를 되돌려도 이미 공유한 링크는 별칭으로 보존한다. 일반
운영 감사 이벤트는 변경 열 이름·수정 이력 ID만 기록하며, 전후 값은 접근이 제한된
수정 이력 테이블에만 남긴다.

## 편집 항목

| 화면 입력                  | DB 열                                                   |
| -------------------------- | ------------------------------------------------------- |
| 이름 / 영문 / 한자         | name / name_en / 일본 작가 name_ja, 그 외 name_zh       |
| 호                         | art_name_ko 또는 art_name_hanja                         |
| 소개 / 영문 소개           | bio / bio_en                                            |
| 출생연도 / 전문 분야       | birth_year / specialties                                |
| 경력(연도 선택, 내용 필수) | career_entries JSONB                                    |
| SNS·홈페이지               | social_links JSONB                                      |
| 작가의 메시지(1,000자)     | artist_message                                          |
| 대표 작품                  | featured_artwork_id                                     |
| 사진                       | profile_image_path (서버 생성 경로), profile_image=NULL |

이름 편집은 2026-10-25 사용자 요청으로 허용했다. 한자 이름은 서버가 읽은 국적에
따라 일본 작가의 원어 이름(name_ja) 또는 name_zh에 저장한다. 국적이나 DB 열
이름을 요청으로 지정할 수 없다. 고치지 않은 한자 이름은 보내지 않아 기존 번역을
유지한다. 일본 작가가 한자 이름을 명시적으로 지우면 name_ja와 예전 대체값
name_zh를 함께 비워 다른 이름이 되살아나지 않게 한다. 이전 값은 수정 이력에서
확인하고 되돌릴 수 있다. 이름이 바뀌어도 slug는 자동 변경하지 않는다. 본인이
주소를 명시적으로 바꾸면 기존 주소를 slug_aliases에 보존한다. 현재 주소와 옛
주소를 포함해 다른 작가의 주소를 가져올 수 없으며, DB 잠금으로 동시 중복을
막는다. 호는 한자 우선으로 표시하되, 호를 고치지 않은 저장은 기존 한글·한자 두
열을 유지한다. SNS는 플랫폼별 ID/전체 HTTPS 주소를 정규화하고, 임의 주소를
서버에서 가져오지 않는다. 사용자 글은 HTML로 해석하지 않는다.

`career_entries=NULL`이면 기존 소개·수상·전시에서 경력을 추출한다. 새 구조가
있으면 해당 경력을 우선한다. `[]`는 경력을 지웠다는 뜻이다. 대표 작품은 본인의
검토 완료 공개 작품만 서버와 DB 트리거가 허용한다. 공개 페이지는 anon으로 읽은
published 작품 중에서만 대표 작품을 찾는다. 작품이 비공개가 되면 표시하지
않는다. 작가 메시지는 공개 페이지 상단에 고정되는 글이며 게시글
피드·댓글·팔로우는 이 단계에 포함하지 않는다.

## 사진 보안

브라우저는 JPEG/PNG/WebP 원본을 3:4로 조절해 축소한다. 키보드로 확대·좌우·상하
위치를 바꿀 수 있다. 서버는 실제 요청 스트림을 제한하고, Sharp로 최대 4천만
픽셀을 디코딩한 뒤 900×1200 WebP로 재인코딩해 메타데이터를 제거한다. 사용자
파일명이나 저장 경로는 받지 않는다.

`artist-profile-images`는 비공개 버킷이다. Storage 쓰기는 서버 전용이며, 일반
클라이언트는 서명 URL 생성·목록 조회로 사진을 노출할 수 없다. 공개 GET
`/api/artists/[id]/portrait`는 고정 anon으로 작가 행과 정확한 객체 경로를
확인한다. 숨긴 작가·다른 작가의 경로·현재 연결되지 않은 객체는 공개하지 않는다.
본인 미리보기 GET은 인증·연결 조건을 재확인한다.

이미지 응답은 no-store이며, 해당 URL은 Next 이미지 optimizer에서 거부한다.
화면은 이 사진만 unoptimized로 요청한다. 리다이렉트로 optimizer를 우회하지
못하도록 `images.maximumRedirects=0`을 사용한다. 이미 열어 본 사진이나 외부에서
복사한 이미지까지 회수한다는 뜻은 아니다.

업로드는 매번 새 UUID 경로로 수행한다. DB가 충돌을 확정하면 새 업로드만
정리한다. DB 저장 응답이 유실되어 성공 여부가 불명확하면 연결된 사진을 삭제하지
않도록 비공개 객체를 보존한다. 이 객체의 후속 정리는 DB 참조와 진행 중인 요청이
없는지 운영자가 확인한 후 수행한다. 기존 사진은 자동 삭제하지 않는다.

## 화면과 저장

내 작가 공간은 연결된 작가별 편집 버튼·공개 페이지 링크·누락 항목 우선 목록을
표시한다. 편집은 탭 없는 한 페이지와 하단 고정 저장 버튼이다. 입력 17px 이상,
버튼 높이 48px 이상과 사무국 연락처를 제공한다. 한국어·영어·일본어·번체 문구를
지원한다. 공개 상태는 기존 회원 등급·회비 규정을 따른다.

현재 updated_at을 조건으로 저장해 오래된 화면의 덮어쓰기를 막는다. 사진 처리 중
저장은 막고, 처리 완료 후에만 활성화한다. 실패 시 입력을 유지하고 다시 로그인할
링크나 충돌 안내를 제공한다. 탭 임시 입력은 계정·작가별 sessionStorage에
기록하고 명시적으로 복구한다. 미완성 경력·SNS도 복구하되, 제출 시에는 완성도를
검증한다. 사진 파일은 브라우저 저장소에 기록하지 않으므로 새로고침 후 다시
골라야 한다. 계정 전환이나 연결 변경 시 이전 요청의 응답으로 새 화면을 덮지
않는다.

## 적용 순서와 검증

1. 운영 DB 변경 전 `~/Developer/Archive/`에 기존 스키마·권한·Storage 설정을
   비공개로 백업한다. 기존 값 갱신이 필요하면 이전 값을 WHERE 조건에 건다.
2. `20261025220000_member_artist_profiles.sql` →
   `20261025220100_member_portrait_bucket.sql` →
   `20261025220200_artist_message_featured_work.sql` →
   `20261025220300_member_profile_revision_fields.sql` →
   `20261025220400_member_artist_page_slug.sql` →
   `20261025220500_featured_work_visibility_guard.sql` 순서로 적용한다. 기존
   마이그레이션 재실행이나 db:push는 하지 않는다.
3. 새 공개 열 SELECT grant, 비공개 버킷·정책과 생성 타입을 확인한 다음 배포한다.
4. 연결된 가짜 계정으로 업로드→저장→공개 페이지와 숨김 후 사진 404를 확인한다.

검증 명령(격리된 로컬 Supabase만 허용):

```bash
SUPABASE_WORKDIR=/private/tmp/asca-member-profile-db node scripts/test-member-profiles.mjs
AUTH_LOCAL_WORKDIR=/private/tmp/asca-member-profile-db npx playwright test --config playwright.auth.config.ts
npm run type-check
npm run lint
env -u NODE_ENV npm run build
```

CI archive-db는 실제 RLS·Storage 검사, 프로필/로그인·재설정 브라우저 검사, 생성
타입 비교와 로컬 DB를 사용하는 전체 빌드를 수행한다. 테스트는 가짜 데이터만
사용하고 생성한 계정·작가·작품·사진을 정리한다. DB 덤프·실제 작가 목록·키를
저장소에 넣지 않는다.
