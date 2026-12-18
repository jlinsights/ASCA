/**
 * @jest-environment node
 */
// 'artwork-images' 는 공개 버킷 — 숨김 작가 작품 32점까지 올라가지 않게 거른다(2026-12-18).
const {
  hasServableImage,
  uploadDecision,
  splitTargets,
  findDuplicates,
} = require('../artwork-upload-targets')

const work = (overrides: Record<string, unknown> = {}) => ({
  status: 'published',
  images: {},
  artist: { visibility: 'public' },
  ...overrides,
})

describe('uploadDecision', () => {
  it('공개 작가의 게시 작품이고 이미지가 없으면 올린다', () => {
    expect(uploadDecision(work())).toEqual({ upload: true })
    expect(uploadDecision(work({ images: null }))).toEqual({ upload: true })
  })

  it('숨김 작가나 작가 정보가 없는 작품은 건너뛴다', () => {
    expect(uploadDecision(work({ artist: { visibility: 'hidden' } }))).toEqual({
      skip: '공개 작가가 아님',
    })
    expect(uploadDecision(work({ artist: null }))).toEqual({ skip: '공개 작가가 아님' })
  })

  it('게시되지 않은 작품은 건너뛴다', () => {
    expect(uploadDecision(work({ status: 'draft' }))).toEqual({ skip: '게시되지 않은 작품' })
  })

  it('이미지가 있으면 건너뛰고, --replace 면 교체한다', () => {
    const withImage = work({ images: { main: { url: 'https://x/a.webp' } } })
    expect(uploadDecision(withImage)).toEqual({ skip: '이미지 있음(--replace 로 교체)' })
    expect(uploadDecision(withImage, { replace: true })).toEqual({ upload: true })
  })

  it('--replace 여도 숨김 작가 작품은 올리지 않는다', () => {
    expect(uploadDecision(work({ artist: { visibility: 'hidden' } }), { replace: true })).toEqual({
      skip: '공개 작가가 아님',
    })
  })
})

describe('hasServableImage — 화면(lib/api/artwork-image.ts)과 같은 판정', () => {
  it('Storage 경로(bucket+path)만 있어도 이미지가 있다', () => {
    expect(hasServableImage({ main: { bucket: 'artwork-images', path: 'abc/main.webp' } })).toBe(
      true
    )
    expect(hasServableImage({ main: { path: 'abc/main.webp' } })).toBe(true)
  })

  it('다른 버킷이나 이상한 경로는 이미지로 보지 않는다', () => {
    expect(hasServableImage({ main: { bucket: 'other', path: 'abc/main.webp' } })).toBe(false)
    expect(hasServableImage({ main: { path: '../x.webp' } })).toBe(false)
  })

  it('공개 https 주소와 /images/ 경로는 이미지가 있다', () => {
    expect(hasServableImage({ main: { url: 'https://cdn.example.com/a.webp' } })).toBe(true)
    expect(hasServableImage({ main: { url: '/images/gallery/a.jpg' } })).toBe(true)
  })

  it('Google Drive 주소·placeholder·빈 값은 이미지가 없다', () => {
    expect(hasServableImage({ main: { url: 'https://drive.google.com/file/d/x/view' } })).toBe(
      false
    )
    expect(hasServableImage({ main: { url: 'https://docs.google.com/x' } })).toBe(false)
    expect(hasServableImage({ main: { url: '/placeholder.svg' } })).toBe(false)
    expect(hasServableImage(null)).toBe(false)
    expect(hasServableImage({})).toBe(false)
  })

  it('Storage 경로가 있으면 --replace 없이 덮어쓰지 않는다', () => {
    const linked = work({ images: { main: { bucket: 'artwork-images', path: 'abc/main.webp' } } })
    expect(uploadDecision(linked)).toEqual({ skip: '이미지 있음(--replace 로 교체)' })
  })

  it('Drive 주소만 있으면(화면에 안 나옴) 올린다', () => {
    const drive = work({ images: { main: { url: 'https://drive.google.com/file/d/x/view' } } })
    expect(uploadDecision(drive)).toEqual({ upload: true })
  })
})

describe('splitTargets', () => {
  it('올릴 것과 건너뛸 것을 사유와 함께 나눈다', () => {
    const a = { file: 'a.jpg', artwork: work() }
    const b = { file: 'b.jpg', artwork: work({ artist: { visibility: 'hidden' } }) }
    expect(splitTargets([a, b], {})).toEqual({
      targets: [a],
      skipped: [{ ...b, reason: '공개 작가가 아님' }],
    })
  })
})

describe('findDuplicates', () => {
  it('건너뛸 작품의 중복은 대상만 검사하면 걸리지 않는다', () => {
    const hidden = work({ artist: { visibility: 'hidden' } })
    const matched = [
      { file: 'h1.jpg', artwork: { ...hidden, id: 'h' } },
      { file: 'h2.jpg', artwork: { ...hidden, id: 'h' } },
      { file: 'ok.jpg', artwork: { ...work(), id: 'ok' } },
    ]
    const { targets } = splitTargets(matched, {})
    expect(findDuplicates(targets)).toEqual([])
    expect(findDuplicates(matched)).toEqual([['h', ['h1.jpg', 'h2.jpg']]])
  })
})
