/**
 * @jest-environment node
 */
// 이미지 최적화가 꺼져(next.config.js images.unoptimized) Storage 원본이 그대로 나간다.
// /artists 모바일에서 작가 사진이 6.3MB(한 장 2.5MB JPG)였다 — 업로드 규칙(최대 변 1200px·WebP)을 벗어난 사진을 고른다.
const {
  MAX_EDGE,
  MAX_BYTES,
  objectPathFromUrl,
  shrinkReason,
  worthReplacing,
  newObjectPath,
} = require('../portrait-shrink')

const SUPABASE_URL = 'https://caxjyimsuvjnbmjoxfad.supabase.co'
const PUBLIC = `${SUPABASE_URL}/storage/v1/object/public/artist-images/`

describe('objectPathFromUrl', () => {
  it('artist-images 공개 주소에서 객체 경로를 꺼낸다', () => {
    expect(objectPathFromUrl(`${PUBLIC}profiles/abc.jpg`, SUPABASE_URL)).toBe('profiles/abc.jpg')
  })

  it('쿼리는 떼고 인코딩된 글자는 푼다', () => {
    expect(objectPathFromUrl(`${PUBLIC}profiles/%EC%9E%91.png?v=2`, SUPABASE_URL)).toBe(
      'profiles/작.png'
    )
  })

  it('다른 버킷·다른 호스트·빈 값은 다루지 않는다', () => {
    expect(
      objectPathFromUrl(
        `${SUPABASE_URL}/storage/v1/object/public/artwork-images/x/main.webp`,
        SUPABASE_URL
      )
    ).toBeNull()
    expect(
      objectPathFromUrl('https://example.com/artist-images/profiles/a.jpg', SUPABASE_URL)
    ).toBeNull()
    expect(objectPathFromUrl('', SUPABASE_URL)).toBeNull()
    expect(objectPathFromUrl(null, SUPABASE_URL)).toBeNull()
  })
})

describe('shrinkReason', () => {
  const ok = { bytes: 80_000, width: 1200, height: 900, format: 'webp' }

  it('규칙 안의 WebP 는 그대로 둔다', () => {
    expect(shrinkReason(ok)).toBeNull()
  })

  it('WebP 가 아니면 줄인다', () => {
    expect(shrinkReason({ ...ok, format: 'png' })).toMatch(/png/)
    expect(shrinkReason({ ...ok, format: 'jpeg' })).toMatch(/jpeg/)
  })

  it('긴 변이 상한을 넘으면 줄인다', () => {
    expect(shrinkReason({ ...ok, width: MAX_EDGE + 1 })).toMatch(/px/)
  })

  it('파일이 상한보다 무거우면 줄인다', () => {
    expect(shrinkReason({ ...ok, bytes: MAX_BYTES + 1 })).toMatch(/KB/)
  })
})

describe('worthReplacing', () => {
  it('새 파일이 10% 이상 가벼울 때만 바꾼다', () => {
    expect(worthReplacing(100_000, 50_000)).toBe(true)
    expect(worthReplacing(100_000, 95_000)).toBe(false)
    expect(worthReplacing(100_000, 120_000)).toBe(false)
  })
})

describe('newObjectPath', () => {
  it('작가 id 와 실행 표식으로 새 자리를 만든다 — 옛 파일을 덮어쓰지 않는다', () => {
    expect(newObjectPath('a1', 'f00d')).toBe('profiles/a1-f00d.webp')
  })
})
