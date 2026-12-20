import 'server-only'
import sharp from 'sharp'
import { hasImageSignature } from '@/lib/profile/portrait'

// 작가가 올린 작품 그림 — 받은 파일을 그대로 두지 않고 다시 인코딩한다(위치·기기 메타데이터 제거,
// 카메라 방향만 픽셀에 반영). 크기는 scripts/upload-artwork-images.mjs 와 같다: 원본 긴 변 2400px,
// 카드용 썸네일 긴 변 1024px.

/** 검토 중 그림을 두는 비공개 버킷(관리자 미리 보기는 몇 분짜리 주소로만 연다) */
export const SUBMISSION_BUCKET = 'archive-private'
/** 승인하면 옮기는 공개 버킷 — 공개 작품 화면이 읽는 곳 */
export const PUBLIC_ARTWORK_BUCKET = 'artwork-images'

const MAIN_EDGE = 2400
const THUMB_EDGE = 1024
const MAIN_QUALITIES = [82, 72, 62]
const MAIN_STORED_MAX_BYTES = 3 * 1024 * 1024
const THUMB_QUALITY = 80
/** 디코딩 전에 거절할 픽셀 수(압축 폭탄 방지) — 약 8000×5000 */
const INPUT_PIXEL_LIMIT = 40_000_000
const ACCEPTED_FORMATS = new Set(['jpeg', 'png', 'webp'])

export class ArtworkImageRejected extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'ArtworkImageRejected'
  }
}

export interface ProcessedArtworkImage {
  main: Buffer
  thumb: Buffer
  width: number
  height: number
}

export async function processArtworkImage(input: Buffer): Promise<ProcessedArtworkImage> {
  if (!hasImageSignature(input)) throw new ArtworkImageRejected('format')
  const options = { limitInputPixels: INPUT_PIXEL_LIMIT, failOn: 'error' } as const
  let format: string | undefined
  let pages: number | undefined
  try {
    const metadata = await sharp(input, options).metadata()
    format = metadata.format
    pages = metadata.pages
  } catch {
    throw new ArtworkImageRejected('unreadable')
  }
  if (!format || !ACCEPTED_FORMATS.has(format) || (pages ?? 1) > 1)
    throw new ArtworkImageRejected('format')
  try {
    // 큰 원본은 한 번만 디코딩한다 — 줄인 픽셀로 원본·썸네일을 만든다
    const { data: pixels, info } = await sharp(input, options)
      .rotate()
      .resize({ width: MAIN_EDGE, height: MAIN_EDGE, fit: 'inside', withoutEnlargement: true })
      .raw()
      .toBuffer({ resolveWithObject: true })
    const raw = { width: info.width, height: info.height, channels: info.channels }
    let main: Buffer | null = null
    for (const quality of MAIN_QUALITIES) {
      const data = await sharp(pixels, { raw }).webp({ quality }).toBuffer()
      if (data.length <= MAIN_STORED_MAX_BYTES) {
        main = data
        break
      }
    }
    if (!main) throw new ArtworkImageRejected('size')
    const thumb = await sharp(pixels, { raw })
      .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: THUMB_QUALITY })
      .toBuffer()
    return { main, thumb, width: info.width, height: info.height }
  } catch (error) {
    if (error instanceof ArtworkImageRejected) throw error
    throw new ArtworkImageRejected('decode')
  }
}

/** 검토 중 그림 경로 — 올릴 때마다 새 폴더라 덮어쓰지 않는다. DB 함수가 앞부분을 다시 확인한다 */
export function submissionImagePaths(artistId: string, run: string) {
  const dir = `artwork-submissions/${artistId}/${run}`
  return { main: `${dir}/web.webp`, thumb: `${dir}/thumb.webp` }
}

/** 승인 뒤 공개 경로 — 기존 작품 그림과 같은 <작품 id>/<실행 id>/ 꼴 */
export function publicImagePaths(artworkId: string, run: string) {
  const dir = `${artworkId}/${run}`
  return { main: `${dir}/web.webp`, thumb: `${dir}/thumb.webp` }
}

/** artworks.images.main 에 넣는 그림 정보 */
export function imageRecord(
  bucket: string,
  paths: { main: string; thumb: string },
  size: { width: number; height: number }
) {
  return {
    bucket,
    path: paths.main,
    thumbnailPath: paths.thumb,
    width: size.width,
    height: size.height,
  }
}

/** images.main 에서 지울 경로를 꺼낸다 — 정해진 버킷·문자열 경로만 */
export function storedImagePaths(main: unknown, bucket: string): string[] {
  if (!main || typeof main !== 'object') return []
  const record = main as Record<string, unknown>
  if (record.bucket !== bucket) return []
  return [record.path, record.thumbnailPath].filter(
    (value): value is string => typeof value === 'string' && value.length > 0
  )
}
