/**
 * 작품 이미지 업로드 대상 판단 — scripts/upload-artwork-images.mjs 가 쓰는 순수 함수.
 *
 * 'artwork-images' 는 공개 버킷이라 올린 파일은 주소만 알면 누구나 본다.
 * 그래서 화면에 나오는 작품(공개 작가의 게시 작품)에만 올린다.
 * 이미 이미지가 있는 작품은 기본으로 건너뛴다 — 바꾸려면 --replace.
 */

/** 올릴지, 건너뛸지와 그 사유. artwork 는 { status, images, artist: { visibility } } */
function uploadDecision(artwork, { replace = false } = {}) {
  if (artwork.status !== 'published') return { skip: '게시되지 않은 작품' }
  if (artwork.artist?.visibility !== 'public') return { skip: '공개 작가가 아님' }
  if (!replace && artwork.images?.main?.url) return { skip: '이미지 있음(--replace 로 교체)' }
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

module.exports = { uploadDecision, splitTargets }
