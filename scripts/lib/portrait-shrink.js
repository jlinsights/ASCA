/**
 * 작가 프로필 사진 축소 판단 — scripts/shrink-artist-portraits.mjs 가 쓰는 순수 함수.
 * 업로드 규칙(scripts/upload-artist-portraits.mjs)과 같은 기준: 긴 변 1200px 이하 WebP.
 * 이미지 최적화가 꺼져 있어(next.config.js images.unoptimized) Storage 원본이 그대로 나간다.
 */
const BUCKET = 'artist-images'
const MAX_EDGE = 1200
const QUALITY = 85
/** 규칙 안의 WebP 라도 이보다 무거우면 다시 줄인다 */
const MAX_BYTES = 300 * 1024
/** 새 파일이 이 비율 아래로 가벼워질 때만 바꾼다 — 거의 같은 크기로 주소만 바꾸지 않는다 */
const MIN_SAVING = 0.9

/** 이 프로젝트의 artist-images 공개 주소면 객체 경로를, 아니면 null 을 돌려준다 */
function objectPathFromUrl(url, supabaseUrl) {
  if (typeof url !== 'string' || !url) return null
  const prefix = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/`
  if (!url.startsWith(prefix)) return null
  const rest = url.slice(prefix.length).split(/[?#]/)[0]
  if (!rest) return null
  try {
    return decodeURIComponent(rest)
  } catch {
    return null
  }
}

/** 줄여야 하면 사유를, 규칙 안이면 null 을 돌려준다 */
function shrinkReason({ bytes, width, height, format }) {
  if (format !== 'webp') return `${format} → webp`
  if (Math.max(width, height) > MAX_EDGE) return `${Math.max(width, height)}px > ${MAX_EDGE}px`
  if (bytes > MAX_BYTES) return `${Math.round(bytes / 1024)}KB > ${MAX_BYTES / 1024}KB`
  return null
}

function worthReplacing(oldBytes, newBytes) {
  return newBytes < oldBytes * MIN_SAVING
}

/** 실행마다 고유한 자리 — 옛 파일을 덮어쓰거나 지우지 않는다 */
function newObjectPath(artistId, runId) {
  return `profiles/${artistId}-${runId}.webp`
}

module.exports = {
  BUCKET,
  MAX_EDGE,
  QUALITY,
  MAX_BYTES,
  objectPathFromUrl,
  shrinkReason,
  worthReplacing,
  newObjectPath,
}
