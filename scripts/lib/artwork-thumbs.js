/**
 * 작품 카드용 썸네일 판단 — scripts/make-artwork-thumbnails.mjs 가 쓰는 순수 함수.
 * 이미지 최적화가 꺼져 있어(next.config.js images.unoptimized) 카드·목록에 원본(최대 2400px)이 그대로 나갔다.
 * 화면은 lib/api/artwork-image.ts 의 artworkThumbUrl 이 images.main.thumbnailPath 를 읽는다.
 */
const BUCKET = 'artwork-images'
/** 카드 높이 최대 280px(데스크톱)·작가 상세 액자 최대 440px 을 2배 화면에서 채우는 크기 */
const THUMB_EDGE = 1024
const QUALITY = 80
/** 썸네일이 원본의 90% 미만일 때만 만든다 — 이미 작은 원본은 그대로 쓴다 */
const MIN_SAVING = 0.9

function safePath(path) {
  return (
    typeof path === 'string' &&
    path.length > 0 &&
    path.split('/').every(part => part && part !== '.' && part !== '..')
  )
}

/** 썸네일을 만들 원본 경로를, 만들 필요가 없으면 { skip: 사유 } 를 돌려준다 */
function thumbSource(images) {
  const main = images && typeof images === 'object' ? images.main : undefined
  if (!main || typeof main !== 'object') return { skip: '이미지 없음' }
  if (main.bucket !== undefined && main.bucket !== BUCKET) return { skip: '다른 버킷' }
  if (!safePath(main.path)) return { skip: 'Storage 경로 없음' }
  if (main.thumbnailPath !== undefined && main.thumbnailPath !== null)
    return { skip: '썸네일 있음' }
  return { path: main.path }
}

/** 원본과 같은 폴더, 실행마다 고유한 이름 — 덮어쓰지 않아 CDN 캐시가 옛 파일을 주지 않는다 */
function thumbPath(mainPath, runId) {
  const dir = mainPath.split('/').slice(0, -1).join('/')
  return `${dir ? `${dir}/` : ''}thumb-${runId}.webp`
}

/** images 를 바꾸지 않고 thumbnailPath 만 더한 새 객체 */
function withThumbnail(images, path) {
  return { ...images, main: { ...images.main, thumbnailPath: path } }
}

/** 원본도 실행마다 새 이름 — 덮어쓰지 않아 1년 캐시가 상세 화면에 옛 그림을 주지 않는다 */
function mainPath(artworkId, runId) {
  return `${artworkId}/main-${runId}.webp`
}

function worthThumb(thumbBytes, mainBytes) {
  return thumbBytes < mainBytes * MIN_SAVING
}

/**
 * 원본을 새로 올린 뒤의 images — 옛 썸네일은 버리고(옛 그림이 카드에 남지 않게) 새 썸네일이 있으면 적는다.
 * 옛 Drive 주소는 original_url 로 남긴다. 다른 키는 그대로 둔다.
 */
function mainImages(images, { url, objectPath, width, height, file, thumbnailPath }) {
  const previous = images?.main ?? {}
  return {
    ...(images ?? {}),
    main: {
      url,
      path: objectPath,
      width,
      height,
      original_file: file,
      ...(previous.url && !previous.path ? { original_url: previous.url } : {}),
      ...(previous.original_url ? { original_url: previous.original_url } : {}),
      ...(thumbnailPath ? { thumbnailPath } : {}),
    },
  }
}

module.exports = {
  BUCKET,
  THUMB_EDGE,
  QUALITY,
  MIN_SAVING,
  thumbSource,
  thumbPath,
  withThumbnail,
  worthThumb,
  mainPath,
  mainImages,
}
