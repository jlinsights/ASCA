/**
 * 작품 이미지 업로드 대상 판단 — scripts/upload-artwork-images.mjs 가 쓰는 순수 함수.
 *
 * 'artwork-images' 는 공개 버킷이라 올린 파일은 주소만 알면 누구나 본다.
 * 그래서 화면에 나오는 작품(공개 작가의 게시 작품)에만 올린다.
 * 이미 이미지가 있는 작품은 기본으로 건너뛴다 — 바꾸려면 --replace.
 */

// 화면이 이미지로 쓰지 않는 주소 — lib/api/artwork-image.ts 의 UNSERVABLE_HOSTS 와 같다
const UNSERVABLE_HOSTS = ['drive.google.com', 'docs.google.com']

/**
 * 화면에 실제로 나오는 이미지가 있는지 — lib/api/artwork-image.ts artworkImageUrl() 과 같은 판정.
 * Storage 경로(bucket+path, connect-public-media.mjs 형식)도 이미지로 본다.
 * 비공개 Google Drive 주소와 /placeholder.svg 는 작품 이미지가 아니므로 없음으로 본다.
 */
function hasServableImage(images) {
  const main = images && typeof images === 'object' ? images.main : null
  if (!main || typeof main !== 'object') return false
  const validPath =
    typeof main.path === 'string' &&
    (main.bucket === undefined || main.bucket === 'artwork-images') &&
    main.path.split('/').every(part => part && part !== '.' && part !== '..')
  if (validPath) return true
  const url = main.url
  if (typeof url !== 'string') return false
  if (url.startsWith('/images/')) return !url.split('/').includes('..')
  if (!/^https?:\/\//.test(url)) return false
  try {
    return !UNSERVABLE_HOSTS.includes(new URL(url).hostname)
  } catch {
    return false
  }
}

/** 올릴지, 건너뛸지와 그 사유. artwork 는 { status, images, artist: { visibility } } */
function uploadDecision(artwork, { replace = false } = {}) {
  if (artwork.status !== 'published') return { skip: '게시되지 않은 작품' }
  if (artwork.artist?.visibility !== 'public') return { skip: '공개 작가가 아님' }
  if (!replace && hasServableImage(artwork.images))
    return { skip: '이미지 있음(--replace 로 교체)' }
  return { upload: true }
}

/** 연결된 파일을 올릴 것과 건너뛸 것으로 나눈다 */
function splitTargets(matched, options) {
  const targets = []
  const skipped = []
  for (const m of matched) {
    const decision = uploadDecision(m.artwork, options)
    if (decision.upload) targets.push(m)
    else skipped.push({ ...m, reason: decision.skip })
  }
  return { targets, skipped }
}

/** 한 작품에 파일이 둘 이상 연결된 것 — [[작품 id, [파일...]], ...] */
function findDuplicates(list) {
  const seen = new Map()
  for (const m of list) seen.set(m.artwork.id, [...(seen.get(m.artwork.id) ?? []), m.file])
  return [...seen.entries()].filter(([, files]) => files.length > 1)
}

module.exports = { hasServableImage, uploadDecision, splitTargets, findDuplicates }
