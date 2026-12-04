/**
 * @jest-environment node
 */
// 카드·목록에 2400px 원본이 그대로 나갔다(/artists 모바일 작품 이미지 약 1MB, 2026-12-05).
const { thumbSource, thumbPath, withThumbnail } = require('../artwork-thumbs')

describe('thumbSource', () => {
  it('artwork-images 경로가 있고 썸네일이 없으면 원본 경로를 준다', () => {
    expect(thumbSource({ main: { path: 'w1/main.webp', url: 'x' } })).toEqual({
      path: 'w1/main.webp',
    })
    expect(thumbSource({ main: { bucket: 'artwork-images', path: 'a/b/web.webp' } })).toEqual({
      path: 'a/b/web.webp',
    })
  })

  it('이미 썸네일이 있으면 건너뛴다', () => {
    expect(thumbSource({ main: { path: 'w1/main.webp', thumbnailPath: 'w1/t.webp' } })).toEqual({
      skip: '썸네일 있음',
    })
  })

  it.each([
    [null, '이미지 없음'],
    [{}, '이미지 없음'],
    [{ main: { url: 'https://drive.google.com/x' } }, 'Storage 경로 없음'],
    [{ main: { path: '../etc/passwd' } }, 'Storage 경로 없음'],
    [{ main: { bucket: 'archive-private', path: 'a.jpg' } }, '다른 버킷'],
  ])('다룰 수 없는 모양은 사유와 함께 건너뛴다 — %p', (images, skip) => {
    expect(thumbSource(images)).toEqual({ skip })
  })
})

describe('thumbPath', () => {
  it('원본과 같은 폴더에 실행 표식을 붙여 만든다', () => {
    expect(thumbPath('w1/main.webp', 'abc123')).toBe('w1/thumb-abc123.webp')
    expect(thumbPath('a/b/web.webp', 'r')).toBe('a/b/thumb-r.webp')
    expect(thumbPath('main.webp', 'r')).toBe('thumb-r.webp')
  })
})

describe('withThumbnail', () => {
  it('다른 값은 그대로 두고 thumbnailPath 만 더한 새 객체를 준다', () => {
    const images = { main: { path: 'w1/main.webp', width: 10 }, extra: [1] }
    const next = withThumbnail(images, 'w1/thumb-r.webp')
    expect(next).toEqual({
      main: { path: 'w1/main.webp', width: 10, thumbnailPath: 'w1/thumb-r.webp' },
      extra: [1],
    })
    expect(images.main).not.toHaveProperty('thumbnailPath')
  })
})
