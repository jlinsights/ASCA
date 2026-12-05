import { artworkImageUrl, artworkThumbUrl } from '../artwork-image'

const BASE = 'https://example.supabase.co/storage/v1/object/public/artwork-images'

function withSupabaseUrl(run: () => void) {
  const previous = process.env.NEXT_PUBLIC_SUPABASE_URL
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  try {
    run()
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previous
  }
}

// 이미지 최적화가 꺼져 카드에 2400px 원본(한 장 최대 175KB)이 그대로 나갔다 — /artists 모바일 2026-12-05
describe('artworkThumbUrl', () => {
  it('thumbnailPath 가 있으면 썸네일 주소를 준다', () =>
    withSupabaseUrl(() => {
      expect(
        artworkThumbUrl({ main: { path: 'w1/main.webp', thumbnailPath: 'w1/thumb-abc.webp' } })
      ).toBe(`${BASE}/w1/thumb-abc.webp`)
    }))

  it('썸네일이 없으면 원본 주소로 돌아간다', () =>
    withSupabaseUrl(() => {
      expect(artworkThumbUrl({ main: { path: 'w1/main.webp' } })).toBe(`${BASE}/w1/main.webp`)
      const url = 'https://example.com/a.jpg'
      expect(artworkThumbUrl({ main: { url } })).toBe(url)
    }))

  it('썸네일 경로가 이상하거나 다른 버킷이면 원본을 쓴다', () =>
    withSupabaseUrl(() => {
      expect(artworkThumbUrl({ main: { path: 'w1/main.webp', thumbnailPath: '../x.webp' } })).toBe(
        `${BASE}/w1/main.webp`
      )
      expect(artworkThumbUrl({ main: { path: 'w1/main.webp', thumbnailPath: 42 } })).toBe(
        `${BASE}/w1/main.webp`
      )
      expect(
        artworkThumbUrl({
          main: { bucket: 'archive-private', path: 'a.jpg', thumbnailPath: 'a-thumb.webp' },
        })
      ).toBeNull()
    }))

  it.each([null, undefined, {}, { main: {} }])('모양이 다르면 null — %p', value =>
    expect(artworkThumbUrl(value)).toBeNull()
  )
})

describe('artworkImageUrl', () => {
  it('공개용 Storage 경로를 현재 환경의 주소로 조합한다', () => {
    const previous = process.env.NEXT_PUBLIC_SUPABASE_URL
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    try {
      expect(artworkImageUrl({ main: { bucket: 'artwork-images', path: 'work/main.webp' } })).toBe(
        'https://example.supabase.co/storage/v1/object/public/artwork-images/work/main.webp'
      )
      expect(
        artworkImageUrl({ main: { bucket: 'archive-private', path: 'original.jpg' } })
      ).toBeNull()
      expect(artworkImageUrl({ main: { path: '../original.jpg' } })).toBeNull()
    } finally {
      if (previous === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
      else process.env.NEXT_PUBLIC_SUPABASE_URL = previous
    }
  })
  it('images.main.url 을 꺼낸다', () => {
    const url =
      'https://caxjyimsuvjnbmjoxfad.supabase.co/storage/v1/object/public/artwork-images/a.jpg'
    expect(artworkImageUrl({ main: { url } })).toBe(url)
  })

  it('비공개 Google Drive 링크는 이미지 없음으로 본다', () => {
    expect(artworkImageUrl({ main: { url: 'https://drive.google.com/uc?id=abc' } })).toBeNull()
  })

  it.each([null, undefined, {}, [], 'x', { main: {} }, { main: { url: 'not-a-url' } }])(
    '모양이 다르면 null — %p',
    value => expect(artworkImageUrl(value)).toBeNull()
  )
})
