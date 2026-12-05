/**
 * 커밋 직전 이미지 압축 — scripts/compress-staged-images.mjs(lint-staged)가 쓴다.
 * public/ 에 압축 안 된 JPG·PNG 가 그대로 커밋돼 화면에 원본이 나갔다(500KB 넘는 파일 502개, 2026-12-05).
 * 이름·형식은 그대로 두고 그 자리에서 줄인다 — 코드가 가리키는 경로가 깨지지 않게.
 * 결과가 10% 이상 가볍지 않으면 원본을 그대로 둔다(다시 커밋할 때마다 화질이 깎이지 않게 500KB 이하는 보지 않는다).
 * 이미 팔레트로 줄인 PNG 도 건너뛴다 — JPEG 와 달리 다시 양자화하면 10% 넘게 더 줄며 색이 깎인다.
 */
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')

const MAX_BYTES = 500 * 1024
/** 1920px 화면을 2배 밀도 없이 채우는 정도 — 작품 원본 업로드(upload-artwork-images.mjs)와 같은 상한 */
const MAX_EDGE = 2400
const MIN_SAVING = 0.9
const JPEG = new Set(['.jpg', '.jpeg'])

function needsWork(file, bytes) {
  const ext = path.extname(file).toLowerCase()
  return (JPEG.has(ext) || ext === '.png') && bytes > MAX_BYTES
}

/** APNG 는 첫 IDAT 앞에 acTL 청크가 있다 — sharp 는 첫 프레임만 읽어 정지 이미지로 저장하므로 건너뛴다 */
function isAnimatedPng(buffer) {
  let offset = 8 // PNG 서명
  while (offset + 8 <= buffer.length) {
    const type = buffer.toString('latin1', offset + 4, offset + 8)
    if (type === 'acTL') return true
    if (type === 'IDAT' || type === 'IEND') return false
    offset += 12 + buffer.readUInt32BE(offset)
  }
  return false
}

async function compressImage(file) {
  const input = fs.readFileSync(file)
  if (!needsWork(file, input.length)) return { changed: false, before: input.length }
  if (path.extname(file).toLowerCase() === '.png') {
    if (isAnimatedPng(input)) return { changed: false, before: input.length, skipped: 'animated' }
    // 이미 팔레트로 줄인 PNG 를 다시 양자화하면 색이 또 깎인다(두 번째에도 10% 넘게 줄어 덮어썼다)
    if ((await sharp(input).metadata()).isPalette)
      return { changed: false, before: input.length, skipped: 'palette' }
  }
  // rotate() 로 EXIF 방향을 픽셀에 반영한다 — sharp 는 메타데이터(위치 정보 포함)를 기본으로 버린다
  const pipeline = sharp(input)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
  const output = JPEG.has(path.extname(file).toLowerCase())
    ? await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer()
    : await pipeline.png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer()
  if (output.length >= input.length * MIN_SAVING)
    return { changed: false, before: input.length, after: output.length }
  fs.writeFileSync(file, output)
  return { changed: true, before: input.length, after: output.length }
}

module.exports = { MAX_BYTES, MAX_EDGE, needsWork, compressImage }
