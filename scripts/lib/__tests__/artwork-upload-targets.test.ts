/**
 * @jest-environment node
 */
// 'artwork-images' 는 공개 버킷 — 숨김 작가 작품 32점까지 올라가지 않게 거른다(2026-12-18).
const { uploadDecision, splitTargets } = require('../artwork-upload-targets')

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
