import 'server-only'
import sharp from 'sharp'

// 작가 본인이 올리는 프로필 사진 — scripts/upload-artist-portraits.mjs 와 같은 버킷·폴더·크기.
// 받은 파일을 그대로 두지 않고 다시 인코딩한다: 위치·기기 메타데이터를 버리고 카메라 방향만 픽셀에 반영한다.

export const PORTRAIT_BUCKET = 'artist-images'
/** 저장하는 사진의 긴 변 — 운영 사진과 같다 */
export const PORTRAIT_MAX_EDGE = 1200
/** 서버가 받는 파일 한도. 브라우저가 먼저 줄여 보내므로 넉넉하다(Vercel 요청 한도 4.5MB 아래) */
export const PORTRAIT_UPLOAD_MAX_BYTES = 4 * 1024 * 1024
/** 다시 인코딩한 뒤 저장 한도 */
const PORTRAIT_STORED_MAX_BYTES = 1024 * 1024
/** 디코딩 전에 거절할 픽셀 수(압축 폭탄 방지) — 약 6000×4000, 휴대전화 원본 사진이 들어간다 */
const INPUT_PIXEL_LIMIT = 25_000_000
const ACCEPTED_FORMATS = new Set(['jpeg', 'png', 'webp'])
const QUALITIES = [85, 75, 65]

export class PortraitRejected extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'PortraitRejected'
  }
}

/** 파일 첫 바이트로 JPEG·PNG·WebP 인지 본다 — 디코더에 넘기기 전에 다른 형식을 거른다 */
export function hasImageSignature(input: Uint8Array): boolean {
  const at = (offset: number, bytes: number[]) => bytes.every((b, i) => input[offset + i] === b)
  return (
    at(0, [0xff, 0xd8, 0xff]) ||
    at(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ||
    (at(0, [0x52, 0x49, 0x46, 0x46]) && at(8, [0x57, 0x45, 0x42, 0x50]))
  )
}

export async function processPortrait(input: Buffer): Promise<Buffer> {
  if (!hasImageSignature(input)) throw new PortraitRejected('format')
  const options = { limitInputPixels: INPUT_PIXEL_LIMIT, failOn: 'error' } as const
  let format: string | undefined
  try {
    format = (await sharp(input, options).metadata()).format
  } catch {
    throw new PortraitRejected('unreadable')
  }
  if (!format || !ACCEPTED_FORMATS.has(format)) throw new PortraitRejected('format')
  try {
    // 큰 원본은 한 번만 디코딩한다 — 줄인 픽셀로 화질만 바꿔 다시 인코딩
    const { data: pixels, info } = await sharp(input, options)
      .rotate()
      .resize({
        width: PORTRAIT_MAX_EDGE,
        height: PORTRAIT_MAX_EDGE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .raw()
      .toBuffer({ resolveWithObject: true })
    const raw = { width: info.width, height: info.height, channels: info.channels }
    for (const quality of QUALITIES) {
      const data = await sharp(pixels, { raw }).webp({ quality }).toBuffer()
      if (data.length <= PORTRAIT_STORED_MAX_BYTES) return data
    }
  } catch {
    throw new PortraitRejected('decode')
  }
  throw new PortraitRejected('size')
}

/** 올릴 때마다 새 이름 — 옛 파일은 지우지도 덮어쓰지도 않아 사무국이 되돌리면 옛 주소가 그대로 열린다 */
export function portraitPath(artistId: string, stamp: string): string {
  return `profiles/${artistId}-self-${stamp}.webp`
}
