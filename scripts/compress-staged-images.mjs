#!/usr/bin/env node
/**
 * 커밋 직전에 lint-staged 가 부른다 — 500KB 넘는 JPG·PNG 를 그 자리에서 줄인다(이름·형식 그대로).
 * lint-staged 가 바뀐 파일을 다시 스테이징한다. 판단·압축은 scripts/lib/staged-images.js.
 *
 * 건너뛰기: SKIP_IMAGE_COMPRESS=1 git commit ...  (원본 그대로 올려야 할 때만)
 * 직접 실행: node scripts/compress-staged-images.mjs <파일...>
 */
import images from './lib/staged-images.js'

const { compressImage } = images
const kb = bytes => `${Math.round(bytes / 1024)}KB`

if (process.env.SKIP_IMAGE_COMPRESS === '1') {
  console.log('이미지 압축 건너뜀 (SKIP_IMAGE_COMPRESS=1)')
  process.exit(0)
}

let failed = 0
for (const file of process.argv.slice(2)) {
  try {
    const r = await compressImage(file)
    if (r.skipped === 'animated') console.log(`⏭  ${file} — 움직이는 PNG 라 그대로 둠`)
    else if (r.skipped === 'palette') console.log(`⏭  ${file} — 이미 줄인 PNG 라 그대로 둠`)
    else if (r.changed) console.log(`🗜  ${file} — ${kb(r.before)} → ${kb(r.after)}`)
    else if (r.after) console.warn(`⚠  ${file} — ${kb(r.before)}, 더 줄지 않아 그대로 둠`)
  } catch (error) {
    // 읽지 못하는 이미지가 커밋 전체를 막지 않게 알리고 넘어간다
    failed += 1
    console.warn(`⚠  ${file} — 압축 실패, 그대로 둠: ${error.message}`)
  }
}
if (failed) console.warn(`⚠  ${failed}개는 압축하지 못했습니다.`)
