/**
 * 작품 카드용 썸네일 판단 — scripts/make-artwork-thumbnails.mjs 가 쓰는 순수 함수.
 * 이미지 최적화가 꺼져 있어(next.config.js images.unoptimized) 카드·목록에 원본(최대 2400px)이 그대로 나갔다.
 * 화면은 lib/api/artwork-image.ts 의 artworkThumbUrl 이 images.main.thumbnailPath 를 읽는다.
 */
const BUCKET = 'artwork-images'
/** 카드 높이 최대 280px(데스크톱)·작가 상세 액자 최대 440px 을 2배 화면에서 채우는 크기 */
const THUMB_EDGE = 1024
const QUALITY = 80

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

module.exports = { BUCKET, THUMB_EDGE, QUALITY, thumbSource, thumbPath, withThumbnail }
