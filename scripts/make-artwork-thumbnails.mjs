#!/usr/bin/env node
/**
 * 작품 카드·목록용 썸네일(긴 변 1024px WebP)을 만들어 올리고 images.main.thumbnailPath 에 적는다.
 *
 * 이미지 최적화가 꺼져 있어(next.config.js images.unoptimized) 카드에 원본(최대 2400px)이 그대로 나갔다.
 * 2026-12-05 /artists 모바일에서 작품 카드 12장이 약 1MB(한 장 최대 175KB)였다.
 * 화면은 lib/api/artwork-image.ts 의 artworkThumbUrl 이 썸네일이 있으면 쓰고, 없으면 원본을 쓴다.
 *
 * 사용법:
 *   node scripts/make-artwork-thumbnails.mjs            # 미리 보기 — 만들 썸네일과 예상 크기만 출력, 아무것도 쓰지 않는다
 *   node scripts/make-artwork-thumbnails.mjs --apply    # 썸네일 업로드 + images.main.thumbnailPath 기록 (백업 먼저)
 *
 * 새로 올리는 작품은 upload-artwork-images.mjs 가 썸네일까지 만든다. 이 스크립트는 빠진 작품을 채울 때 쓴다.
 *
 * - 이 프로젝트 artwork-images 버킷에 경로(images.main.path)가 있는 작품만 다룬다. 원본은 건드리지 않는다.
 * - 썸네일이 원본보다 10% 이상 가벼울 때만 만든다 — 이미 작은 원본은 그대로 쓴다.
 * - DB 갱신은 읽은 뒤 images 가 그대로일 때만 한다 — 그 사이 바뀐 작품은 건너뛴다.
 *
 * 키: ASCA_SUPABASE_SERVICE_ROLE_KEY. .env.local 은 읽지 않는다(옛 프로젝트를 가리킨다).
 * 키는 화면·로그에 찍지 않는다. 터미널에서 직접 export 해서 쓰고, 대화창(!)에는 붙여 넣지 말 것.
 */
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { createClient } from '@supabase/supabase-js'
import thumbs from './lib/artwork-thumbs.js'

const { BUCKET, THUMB_EDGE, QUALITY, thumbSource, thumbPath, withThumbnail, worthThumb } = thumbs

const PROJECT_REF = 'caxjyimsuvjnbmjoxfad' // ASCA-2026
const SUPABASE_URL = `https://${PROJECT_REF}.supabase.co`
const RUN_ID = randomBytes(6).toString('hex')
const PAGE = 500
const apply = process.argv.includes('--apply')

const key = process.env.ASCA_SUPABASE_SERVICE_ROLE_KEY
if (!key) {
  console.error('❌ ASCA_SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.')
  process.exit(1)
}
const supabase = createClient(SUPABASE_URL, key, { auth: { persistSession: false } })

// PostgREST 는 한 번에 최대 1,000행만 돌려준다 — 잘려서 작품이 조용히 빠지지 않게 나눠 읽는다
async function loadArtworks() {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('artworks')
      .select('id,title,images')
      .not('images', 'is', null)
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(`작품 조회 실패: ${error.message}`)
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

async function inspect(artwork) {
  const source = thumbSource(artwork.images)
  if (source.skip) return { artwork, skip: source.skip }
  const { data: blob, error } = await supabase.storage.from(BUCKET).download(source.path)
  if (error) return { artwork, skip: `내려받기 실패 — ${error.message}` }
  const input = Buffer.from(await blob.arrayBuffer())
  const { data: buffer, info } = await sharp(input)
    .rotate()
    .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer({ resolveWithObject: true })
  if (!worthThumb(buffer.length, input.length))
    return { artwork, skip: `원본이 이미 작음 (${kb(input.length)})` }
  return { artwork, mainPath: source.path, oldBytes: input.length, buffer, info }
}

async function addThumb({ artwork, mainPath, buffer }) {
  const objectPath = thumbPath(mainPath, RUN_ID)
  const { error } = await supabase.storage.from(BUCKET).upload(objectPath, buffer, {
    contentType: 'image/webp',
    upsert: false,
    cacheControl: '31536000',
  })
  if (error) throw new Error(`${artwork.title}: 업로드 실패 — ${error.message}`)
  const { data: updated, error: updateError } = await supabase
    .from('artworks')
    .update({ images: withThumbnail(artwork.images, objectPath) })
    .eq('id', artwork.id)
    // 읽은 뒤 images 가 조금이라도 바뀌었으면(원본 교체·다른 필드 수정) 덮어쓰지 않는다
    .eq('images', JSON.stringify(artwork.images))
    .select('id')
  if (updateError) {
    // 저장됐는지 알 수 없다 — 연결됐을지 모르는 파일은 지우지 않는다
    console.error(`  ⚠ ${artwork.title}: 결과를 알 수 없어 파일을 남김 — ${objectPath}`)
    throw new Error(`${artwork.title}: DB 갱신 실패 — ${updateError.message}`)
  }
  if (!updated.length) {
    // 갱신하지 않았다고 확정된 경우만 — 이번 실행만 쓰는 자리라 지워도 안전하다
    const { error: removeError } = await supabase.storage.from(BUCKET).remove([objectPath])
    if (removeError) console.error(`  ⚠ ${artwork.title}: 올린 파일 회수 실패 — ${objectPath}`)
    throw new Error(`${artwork.title}: 그 사이 이미지가 바뀌어 건너뜀`)
  }
}

function writeBackup(rows) {
  const dir = path.join(os.homedir(), 'Developer/Archive')
  fs.mkdirSync(dir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const file = path.join(dir, `asca-artwork-thumbnails-backup-${stamp}.json`)
  const data = rows.map(({ artwork }) => ({ id: artwork.id, images: artwork.images }))
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
  return file
}

const kb = bytes => `${Math.round(bytes / 1024)}KB`

const artworks = await loadArtworks()
const results = []
for (const artwork of artworks) {
  // 손상된 이미지 한 장이 나머지 작품의 미리 보기·적용을 막지 않게 작품별로 가둔다
  try {
    results.push(await inspect(artwork))
  } catch (error) {
    results.push({ artwork, skip: `이미지를 읽지 못함 — ${error.message}` })
  }
}
const ready = results.filter(r => r.buffer)
const skipped = results.filter(r => r.skip)
const reasons = {}
for (const s of skipped) reasons[s.skip] = (reasons[s.skip] ?? 0) + 1

const before = ready.reduce((sum, r) => sum + r.oldBytes, 0)
const after = ready.reduce((sum, r) => sum + r.buffer.length, 0)
console.log(
  `이미지 있는 작품 ${artworks.length} · 썸네일 만들 것 ${ready.length} · 건너뜀 ${skipped.length}`
)
for (const r of ready)
  console.log(
    `  ✓ ${r.artwork.title} — ${kb(r.oldBytes)} → ${kb(r.buffer.length)} ${r.info.width}×${r.info.height}`
  )
for (const [reason, count] of Object.entries(reasons)) console.log(`  – ${reason}: ${count}`)
if (ready.length) console.log(`\n카드에 나가는 크기 합계 ${kb(before)} → ${kb(after)}`)

if (!apply) {
  console.log('\n미리 보기입니다. 바꾸려면 --apply 를 붙여 다시 실행하세요.')
  process.exit(0)
}
if (ready.length === 0) process.exit(0)

console.log(`\n백업: ${writeBackup(ready)}`)
let failed = 0
for (const r of ready) {
  try {
    await addThumb(r)
    console.log(`  ⬆ ${r.artwork.title} — ${kb(r.buffer.length)}`)
  } catch (error) {
    failed += 1
    console.error(`  ❌ ${error.message}`)
  }
}
console.log(`\n완료: ${ready.length - failed}/${ready.length}`)
process.exit(failed ? 1 : 0)
