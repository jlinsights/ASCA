#!/usr/bin/env node
/**
 * 작품 이미지 → Supabase Storage(ASCA-2026, 'artwork-images' 버킷) 업로드
 *
 * 원본은 public/images/artworks/originals/ 에 둔다 (git 에 올리지 않는다 — .gitignore).
 * 파일 이름(확장자 제외)으로 작품을 찾는다:
 *   1) 작품 id(uuid)  2) 기존 Google Drive 파일 id  3) 작품 제목 (공백·대소문자 무시)
 *
 * 사용법:
 *   node scripts/upload-artwork-images.mjs            # 미리 보기 — 무엇이 어느 작품에 붙는지만 출력
 *   node scripts/upload-artwork-images.mjs --apply    # 업로드 + artworks.images 갱신 (백업 먼저)
 *   --dir <폴더>   원본 폴더를 바꾼다 (기본 public/images/artworks/originals)
 *   --replace      이미 이미지가 있는 작품도 교체한다 (기본은 건너뜀)
 *
 * 공개 버킷이라 화면에 나오는 작품, 즉 공개 작가의 게시 작품에만 올린다.
 * 숨김 작가·게시 전 작품은 연결돼도 건너뛴다 (scripts/lib/artwork-upload-targets.js).
 * 하위 폴더(예: review/)는 읽지 않는다.
 *
 * 원본(긴 변 2400px WebP)과 함께 카드용 썸네일(긴 변 1024px)도 만들어 images.main.thumbnailPath 에 적는다.
 * 둘 다 실행마다 새 이름(main-<run>.webp, thumb-<run>.webp)으로 올려 덮어쓰지 않는다 — CDN 이 옛 그림을 주지 않게.
 * 예전 파일은 지우지 않는다(백업 JSON 으로 되돌릴 수 있게).
 * 따로 images:artwork-thumbs 를 돌리지 않아도 된다. 원본보다 10% 이상 가볍지 않으면 썸네일은 만들지 않는다.
 *
 * 키: ASCA_SUPABASE_SERVICE_ROLE_KEY (미리 보기·업로드 모두).
 * .env.local 은 읽지 않는다 — 그 파일은 옛 프로젝트를 가리킨다.
 * 키는 화면·로그에 찍지 않는다. 터미널에서 직접 export 해서 쓰고, 대화창(!)에는 붙여 넣지 말 것.
 */
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { createClient } from '@supabase/supabase-js'
import thumbs from './lib/artwork-thumbs.js'
import uploadTargets from './lib/artwork-upload-targets.js'

const PROJECT_REF = 'caxjyimsuvjnbmjoxfad' // ASCA-2026
const SUPABASE_URL = `https://${PROJECT_REF}.supabase.co`
const {
  BUCKET,
  THUMB_EDGE,
  QUALITY: THUMB_QUALITY,
  thumbPath,
  worthThumb,
  mainPath,
  mainImages,
} = thumbs
const RUN_ID = randomBytes(6).toString('hex')
const MAX_EDGE = 2400
const QUALITY = 82
const EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.tif', '.tiff'])

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dirFlag = process.argv.indexOf('--dir')
const sourceDir =
  dirFlag > -1 && process.argv[dirFlag + 1]
    ? path.resolve(process.argv[dirFlag + 1])
    : path.join(root, 'public/images/artworks/originals')
const apply = process.argv.includes('--apply')
const replace = process.argv.includes('--replace')
const { splitTargets, uploadDecision } = uploadTargets

// 미리 보기와 업로드가 같은 행을 보도록 둘 다 서비스 키로 읽는다 (공개 키는 RLS 로 일부만 보인다)
const key = process.env.ASCA_SUPABASE_SERVICE_ROLE_KEY
if (!key) {
  console.error('❌ ASCA_SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.')
  process.exit(1)
}
const supabase = createClient(SUPABASE_URL, key, { auth: { persistSession: false } })

const normalize = value => value.normalize('NFC').replace(/\s+/g, '').toLowerCase()
const driveId = url =>
  /[?&]id=([\w-]+)/.exec(url ?? '')?.[1] ?? /\/d\/([\w-]+)/.exec(url ?? '')?.[1]

function listSourceFiles() {
  if (!fs.existsSync(sourceDir)) {
    console.error(`❌ 폴더가 없습니다: ${path.relative(root, sourceDir)}`)
    process.exit(1)
  }
  return fs
    .readdirSync(sourceDir)
    .filter(name => !name.startsWith('.') && EXTENSIONS.has(path.extname(name).toLowerCase()))
    .sort()
}

// PostgREST 는 한 번에 최대 1,000행만 준다 — 작품이 그보다 많아도 전부 대조하도록 나눠 읽는다
const PAGE = 1000
async function loadArtworks() {
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('artworks')
      .select('id,title,images,status,artist:artists(visibility)')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(`작품 목록 조회 실패: ${error.message}`)
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

function matchFiles(files, artworks) {
  const byId = new Map(artworks.map(a => [a.id.toLowerCase(), a]))
  const byDrive = new Map()
  const byTitle = new Map()
  for (const artwork of artworks) {
    // 이미 올린 작품은 url 이 Storage 주소이고 Drive 주소는 original_url 에 남아 있다 — 다시 실행해도 찾도록 둘 다 본다
    for (const url of [artwork.images?.main?.url, artwork.images?.main?.original_url]) {
      const drive = driveId(url)
      if (drive) byDrive.set(drive, artwork)
    }
    const title = normalize(artwork.title ?? '')
    byTitle.set(title, [...(byTitle.get(title) ?? []), artwork])
  }

  const matched = []
  const unmatched = []
  for (const file of files) {
    const base = path.basename(file, path.extname(file)).normalize('NFC')
    const titleHits = byTitle.get(normalize(base)) ?? []
    const artwork =
      byId.get(base.toLowerCase()) ??
      byDrive.get(base) ??
      (titleHits.length === 1 ? titleHits[0] : undefined)
    if (artwork)
      matched.push({
        file,
        artwork,
        how: byId.has(base.toLowerCase()) ? 'id' : byDrive.has(base) ? 'drive' : 'title',
      })
    else
      unmatched.push({
        file,
        reason:
          titleHits.length > 1
            ? `같은 제목 ${titleHits.length}건 — id 로 이름을 바꿔 주세요`
            : '일치하는 작품 없음',
      })
  }

  const seen = new Map()
  for (const m of matched) seen.set(m.artwork.id, [...(seen.get(m.artwork.id) ?? []), m.file])
  const duplicates = [...seen.entries()].filter(([, list]) => list.length > 1)
  return { matched, unmatched, duplicates }
}

// 미리 본 뒤 업로드까지 사이에 게시 취소·작가 비공개 전환이 있을 수 있다.
// 공개 버킷에 쓰기 직전에 지금 상태를 다시 읽어 판단한다(RLS 는 Storage 파일을 막지 않는다).
async function currentArtwork(id) {
  const { data, error } = await supabase
    .from('artworks')
    .select('id,title,images,status,artist:artists(visibility)')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(`작품 재조회 실패: ${error.message}`)
  return data
}

/** 지금도 올려도 되는 작품인지. 되면 { artwork }(방금 읽은 행), 아니면 { skip } */
async function recheck(id) {
  const artwork = await currentArtwork(id)
  if (!artwork) return { skip: '작품이 없어짐' }
  const decision = uploadDecision(artwork, { replace })
  return decision.upload ? { artwork } : { skip: decision.skip }
}

async function uploadOne({ file, artwork: listed }) {
  const first = await recheck(listed.id)
  if (first.skip) return { skipped: first.skip }

  const input = fs.readFileSync(path.join(sourceDir, file))
  const { data: buffer, info } = await sharp(input)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer({ resolveWithObject: true })
  const thumb = await sharp(input)
    .rotate()
    .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: THUMB_QUALITY })
    .toBuffer()

  // 원본·썸네일 모두 이번 실행만 쓰는 새 이름 — 덮어쓰지 않으니 DB 를 바꾸기 전까지 화면은 옛 짝을 그대로 보여 준다
  const objectPath = mainPath(listed.id, RUN_ID)
  const thumbObject = worthThumb(thumb.length, buffer.length) ? thumbPath(objectPath, RUN_ID) : null
  const writes = [[objectPath, buffer]]
  if (thumbObject) writes.push([thumbObject, thumb])

  // 공개 버킷 쓰기마다 직전에 자격을 다시 본다. 도중에 자격을 잃으면 이번에 올린 파일을 회수한다
  const uploaded = []
  try {
    for (const [objectName, data] of writes) {
      const check = await recheck(listed.id)
      if (check.skip) {
        await discard(uploaded, file)
        return { skipped: check.skip }
      }
      await put(objectName, data, file)
      uploaded.push(objectName)
    }
  } catch (error) {
    await discard(uploaded, file)
    throw error
  }

  // DB 를 바꾸기 직전에 마지막으로 읽은 행을 기준으로, 그 사이 아무도 바꾸지 않았을 때만 갱신한다
  const last = await recheck(listed.id).catch(error => ({ error }))
  if (last.error) {
    await discard(uploaded, file)
    throw last.error
  }
  if (last.skip) {
    await discard(uploaded, file)
    return { skipped: last.skip }
  }
  const artwork = last.artwork
  // 백업(writeBackup)은 처음 목록의 images 로 썼다. 그 뒤 바뀌었으면 백업으로 되돌릴 수 없으니 건너뛴다
  if (JSON.stringify(artwork.images) !== JSON.stringify(listed.images)) {
    await discard(uploaded, file)
    return { skipped: '목록을 읽은 뒤 이미지가 바뀜(백업과 다름)' }
  }
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath)
  const images = mainImages(artwork.images, {
    url: data.publicUrl,
    objectPath,
    width: info.width,
    height: info.height,
    file,
    thumbnailPath: thumbObject ?? undefined,
  })
  let update = supabase
    .from('artworks')
    .update({ images })
    .eq('id', artwork.id)
    .eq('status', 'published')
  // images 는 jsonb NOT NULL — JSON null 도 값이므로 항상 JSON 값으로 비교한다(.is 는 SQL NULL 만 찾는다)
  update = update.eq('images', JSON.stringify(artwork.images))
  const { data: saved, error: updateError } = await update.select('id')
  if (updateError) {
    // 저장됐는지 알 수 없다 — 연결됐을지 모르는 파일은 지우지 않는다
    console.error(`  ⚠ ${file}: 결과를 알 수 없어 파일을 남김 — ${uploaded.join(', ')}`)
    throw new Error(`${file}: DB 갱신 실패 — ${updateError.message}`)
  }
  if (saved?.length !== 1) {
    // 조건이 맞지 않아 아무 행도 바뀌지 않았다 — 이번 파일은 연결되지 않은 것이 확실하다
    await discard(uploaded, file)
    return { skipped: '그사이 다른 작업이 작품을 바꿈' }
  }
  return {
    title: artwork.title,
    kb: Math.round(buffer.length / 1024),
    size: `${info.width}×${info.height}`,
    thumbKb: thumbObject ? Math.round(thumb.length / 1024) : null,
  }
}

async function put(objectPath, data, file) {
  const { error } = await supabase.storage.from(BUCKET).upload(objectPath, data, {
    contentType: 'image/webp',
    upsert: false,
    cacheControl: '31536000',
  })
  if (error) throw new Error(`${file}: 업로드 실패(${objectPath}) — ${error.message}`)
}

// DB 에 연결되지 않은 것이 확실한 이번 실행의 파일만 지운다
async function discard(paths, file) {
  if (!paths.length) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) {
    // 공개 버킷에 파일이 남았다 — 실패로 집계하고 수동 정리할 경로를 남긴다
    throw new Error(
      `${file}: 올린 파일 회수 실패, 직접 지우세요 — ${BUCKET}/${paths.join(`, ${BUCKET}/`)} (${error.message})`
    )
  }
}

function writeBackup(matched) {
  const dir = path.join(os.homedir(), 'Developer/Archive')
  fs.mkdirSync(dir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const file = path.join(dir, `asca-artwork-images-backup-${stamp}.json`)
  const rows = matched.map(({ artwork }) => ({
    id: artwork.id,
    title: artwork.title,
    images: artwork.images,
  }))
  fs.writeFileSync(file, JSON.stringify(rows, null, 2))
  return file
}

const files = listSourceFiles()
const artworks = await loadArtworks()
const { matched, unmatched, duplicates } = matchFiles(files, artworks)

console.log(
  `원본 ${files.length}개 · 작품 ${artworks.length}점 · 연결 ${matched.length} · 미연결 ${unmatched.length}`
)
for (const m of matched) console.log(`  ✓ [${m.how}] ${m.file} → ${m.artwork.title}`)
for (const u of unmatched) console.log(`  ✗ ${u.file} — ${u.reason}`)
if (duplicates.length) {
  for (const [id, list] of duplicates)
    console.log(`  ⚠ 한 작품(${id})에 파일 ${list.length}개: ${list.join(', ')}`)
  console.error('❌ 한 작품에 파일이 여럿입니다. 하나만 남기고 다시 실행하세요.')
  process.exit(1)
}

const { targets, skipped } = splitTargets(matched, { replace })
const skipCounts = new Map()
for (const s of skipped) skipCounts.set(s.reason, (skipCounts.get(s.reason) ?? 0) + 1)
console.log(`\n올릴 대상 ${targets.length} · 건너뜀 ${skipped.length}`)
for (const [reason, count] of skipCounts) console.log(`  - ${reason}: ${count}`)
for (const t of targets) console.log(`  ⬆ ${t.file} → ${t.artwork.title}`)

if (!apply) {
  console.log('\n미리 보기입니다. 올리려면 --apply 를 붙여 다시 실행하세요.')
  process.exit(0)
}
if (targets.length === 0) process.exit(0)

console.log(`\n백업: ${writeBackup(targets)}`)
let failed = 0
let skippedLate = 0
for (const m of targets) {
  try {
    const r = await uploadOne(m)
    if (r.skipped) {
      skippedLate += 1
      console.log(`  ⏭ ${m.file} → ${m.artwork.title} — 건너뜀(${r.skipped})`)
      continue
    }
    const thumbNote = r.thumbKb === null ? '썸네일 없음(원본이 작음)' : `썸네일 ${r.thumbKb}KB`
    console.log(`  ⬆ ${r.title} — ${r.size}, ${r.kb}KB · ${thumbNote}`)
  } catch (error) {
    failed += 1
    console.error(`  ❌ ${error.message}`)
  }
}
console.log(
  `\n완료: ${targets.length - failed - skippedLate}/${targets.length}` +
    (skippedLate ? ` · 실행 중 자격이 바뀌어 건너뜀 ${skippedLate}` : '')
)
process.exit(failed ? 1 : 0)
