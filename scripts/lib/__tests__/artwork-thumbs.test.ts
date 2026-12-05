/**
 * @jest-environment node
 */
// 카드·목록에 2400px 원본이 그대로 나갔다(/artists 모바일 작품 이미지 약 1MB, 2026-12-05).
const {
  thumbSource,
  thumbPath,
  withThumbnail,
  worthThumb,
  mainPath,
  mainImages,
} = require('../artwork-thumbs')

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

// 같은 경로에 덮어쓰면 1년 캐시 때문에 상세 화면이 옛 그림을 줄 수 있었다 — 실행마다 새 이름
describe('mainPath', () => {
  it('작품 폴더에 실행 표식을 붙인 원본 이름을 준다', () => {
    expect(mainPath('w1', 'abc123')).toBe('w1/main-abc123.webp')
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

describe('worthThumb', () => {
  it('원본보다 10% 이상 가벼울 때만 만든다', () => {
    expect(worthThumb(80, 100)).toBe(true)
    expect(worthThumb(89, 100)).toBe(true)
    expect(worthThumb(90, 100)).toBe(false)
    expect(worthThumb(120, 100)).toBe(false)
  })
})

// 업로드 스크립트가 원본을 바꿀 때 썸네일을 같이 기록한다 — 따로 images:artwork-thumbs 를 돌리지 않아도 되게
describe('mainImages', () => {
  const upload = {
    url: 'https://x/artwork-images/w1/main.webp?v=1',
    objectPath: 'w1/main.webp',
    width: 1600,
    height: 2400,
    file: 'w1.jpg',
  }

  it('새 썸네일을 기록하고 다른 키는 그대로 둔다', () => {
    const next = mainImages({ extra: [1] }, { ...upload, thumbnailPath: 'w1/thumb-r.webp' })
    expect(next).toEqual({
      extra: [1],
      main: {
        url: upload.url,
        path: 'w1/main.webp',
        width: 1600,
        height: 2400,
        original_file: 'w1.jpg',
        thumbnailPath: 'w1/thumb-r.webp',
      },
    })
  })

  it('원본을 바꾸면 옛 썸네일은 지운다 — 옛 그림이 카드에 남지 않게', () => {
    const before = { main: { path: 'w1/main.webp', thumbnailPath: 'w1/thumb-old.webp' } }
    expect(mainImages(before, upload).main).not.toHaveProperty('thumbnailPath')
    expect(
      mainImages(before, { ...upload, thumbnailPath: 'w1/thumb-new.webp' }).main.thumbnailPath
    ).toBe('w1/thumb-new.webp')
  })

  it('옛 Drive 주소는 original_url 로 남긴다', () => {
    expect(mainImages({ main: { url: 'https://drive/x' } }, upload).main.original_url).toBe(
      'https://drive/x'
    )
    expect(
      mainImages({ main: { url: 'a', path: 'p', original_url: 'https://drive/y' } }, upload).main
        .original_url
    ).toBe('https://drive/y')
    expect(mainImages(null, upload).main).not.toHaveProperty('original_url')
  })
})
