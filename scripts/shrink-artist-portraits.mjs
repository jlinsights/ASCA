#!/usr/bin/env node
/**
 * 이미 올라간 작가 프로필 사진 중 업로드 규칙(긴 변 1200px 이하 WebP)을 벗어난 것을 줄여 다시 올린다.
 *
 * 이미지 최적화가 꺼져 있어(next.config.js images.unoptimized) Storage 원본이 그대로 나간다.
 * 2026-12-02 /artists 모바일에서 작가 사진이 6MB 를 넘었다(한 장 2.5MB JPG).
 *
 * 사용법:
 *   node scripts/shrink-artist-portraits.mjs            # 미리 보기 — 줄일 사진과 예상 크기만 출력, 아무것도 쓰지 않는다
 *   node scripts/shrink-artist-portraits.mjs --apply    # 새 WebP 업로드 + artists.profile_image 갱신 (백업 먼저)
 *
 * - 공개(visibility='public') 작가, 이 프로젝트 artist-images 버킷의 사진만 다룬다.
 * - 새 파일은 profiles/<작가 id>-<실행 표식>.webp 로 올린다. 옛 파일은 지우지도 덮어쓰지도 않는다 — 옛 주소는 백업 JSON 에 남는다.
 * - 새 파일이 10% 이상 가벼울 때만 바꾼다.
 * - DB 갱신은 미리 본 옛 값이 그대로일 때만 한다 — 그 사이 다른 사람이 바꿨으면 건너뛴다.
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
import shrink from './lib/portrait-shrink.js'

const {
  BUCKET,
  MAX_EDGE,
  QUALITY,
  objectPathFromUrl,
  shrinkReason,
  worthReplacing,
  newObjectPath,
} = shrink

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

// PostgREST 는 한 번에 최대 1,000행만 돌려준다 — 잘려서 작가가 조용히 빠지지 않게 나눠 읽는다
async function loadArtists() {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('artists')
      .select('id,slug,name,profile_image')
      .eq('visibility', 'public')
      .not('profile_image', 'is', null)
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(`작가 조회 실패: ${error.message}`)
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

async function encode(input) {
  return sharp(input)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer({ resolveWithObject: true })
}

async function inspect(artist) {
  const objectPath = objectPathFromUrl(artist.profile_image, SUPABASE_URL)
  if (!objectPath) return { artist, skip: '다른 버킷·외부 주소' }
  const { data: blob, error } = await supabase.storage.from(BUCKET).download(objectPath)
  if (error) return { artist, skip: `내려받기 실패 — ${error.message}` }
  const input = Buffer.from(await blob.arrayBuffer())
  const meta = await sharp(input).metadata()
  const reason = shrinkReason({
    bytes: input.length,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: meta.format ?? 'unknown',
  })
  if (!reason) return { artist, skip: null }
  const { data: buffer, info } = await encode(input)
  if (!worthReplacing(input.length, buffer.length))
    return { artist, skip: `줄여도 거의 같음 (${kb(input.length)} → ${kb(buffer.length)})` }
  return { artist, reason, oldBytes: input.length, buffer, info }
}

async function replaceOne({ artist, buffer }) {
  const objectPath = newObjectPath(artist.id, RUN_ID)
  const { error } = await supabase.storage.from(BUCKET).upload(objectPath, buffer, {
    contentType: 'image/webp',
    upsert: false,
    cacheControl: '31536000',
  })
  if (error) throw new Error(`${artist.slug}: 업로드 실패 — ${error.message}`)
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath)
  const { data: updated, error: updateError } = await supabase
    .from('artists')
    .update({ profile_image: data.publicUrl })
    .eq('id', artist.id)
    .eq('visibility', 'public')
    .eq('profile_image', artist.profile_image)
    .select('id')
  if (updateError) {
    // 저장됐는지 알 수 없다 — 연결됐을지 모르는 파일은 지우지 않는다
    console.error(
      `  ⚠ ${artist.slug}: 결과를 알 수 없어 파일을 남김 — ${objectPath} (확인 후 직접 정리)`
    )
    throw new Error(`${artist.slug}: DB 갱신 실패 — ${updateError.message}`)
  }
  if (!updated.length) {
    // 갱신하지 않았다고 확정된 경우만 — 이번 실행만 쓰는 자리라 지워도 안전하다
    const { error: removeError } = await supabase.storage.from(BUCKET).remove([objectPath])
    if (removeError) console.error(`  ⚠ ${artist.slug}: 올린 파일 회수 실패 — ${objectPath}`)
    throw new Error(`${artist.slug}: 그 사이 사진이 바뀌었거나 비공개가 되어 건너뜀`)
  }
}

function writeBackup(rows) {
  const dir = path.join(os.homedir(), 'Developer/Archive')
  fs.mkdirSync(dir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const file = path.join(dir, `asca-artist-portraits-shrink-backup-${stamp}.json`)
  const data = rows.map(({ artist }) => ({
    id: artist.id,
    slug: artist.slug,
    profile_image: artist.profile_image,
  }))
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
  return file
}

const kb = bytes => `${Math.round(bytes / 1024)}KB`

const artists = await loadArtists()
const results = []
for (const artist of artists) {
  // 손상됐거나 sharp 가 못 읽는 사진 한 장이 나머지 작가의 미리 보기·적용을 막지 않게 작가별로 가둔다
  try {
    results.push(await inspect(artist))
  } catch (error) {
    results.push({ artist, skip: `사진을 읽지 못함 — ${error.message}` })
  }
}
const ready = results.filter(r => r.buffer)
const skipped = results.filter(r => r.skip)
const fine = results.length - ready.length - skipped.length

const before = ready.reduce((sum, r) => sum + r.oldBytes, 0)
const after = ready.reduce((sum, r) => sum + r.buffer.length, 0)
console.log(
  `사진 있는 공개 작가 ${artists.length} · 줄일 것 ${ready.length} · 규칙 안 ${fine} · 건너뜀 ${skipped.length}`
)
for (const r of ready)
  console.log(
    `  ✓ ${r.artist.name} (${r.artist.slug}) — ${r.reason}: ${kb(r.oldBytes)} → ${kb(r.buffer.length)} ${r.info.width}×${r.info.height}`
  )
for (const s of skipped) console.log(`  – ${s.artist.name} (${s.artist.slug}) — ${s.skip}`)
if (ready.length) console.log(`\n합계 ${kb(before)} → ${kb(after)}`)

if (!apply) {
  console.log('\n미리 보기입니다. 바꾸려면 --apply 를 붙여 다시 실행하세요.')
  process.exit(0)
}
if (ready.length === 0) process.exit(0)

console.log(`\n백업: ${writeBackup(ready)}`)
let failed = 0
for (const r of ready) {
  try {
    await replaceOne(r)
    console.log(`  ⬆ ${r.artist.name} — ${kb(r.buffer.length)}`)
  } catch (error) {
    failed += 1
    console.error(`  ❌ ${error.message}`)
  }
}
console.log(`\n완료: ${ready.length - failed}/${ready.length}`)
process.exit(failed ? 1 : 0)
