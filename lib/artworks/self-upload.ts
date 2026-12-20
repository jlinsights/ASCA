import { z } from 'zod'

// 작가 본인 작품 올리기 — 화면·API·DB 함수(supabase/migrations/20261220120000_artist_artwork_submissions.sql)가
// 같은 칸·한도를 쓴다. 이 파일은 브라우저에서도 쓰므로 서버 전용 모듈을 불러오지 않는다.

/** 서체 고르기 — 저장 값은 기존 작품 기록과 같은 한국어 이름이다. key 는 번역 키 꼬리 */
export const ARTWORK_STYLES = [
  { key: 'Haeseo', value: '해서' },
  { key: 'Haengseo', value: '행서' },
  { key: 'Choseo', value: '초서' },
  { key: 'Haengchoseo', value: '행초서' },
  { key: 'Yeseo', value: '예서' },
  { key: 'Jeonseo', value: '전서' },
  { key: 'Gungche', value: '궁체' },
  { key: 'Panbonche', value: '판본체' },
  { key: 'Heullimche', value: '흘림체' },
  { key: 'Minche', value: '민체' },
  { key: 'Goche', value: '고체' },
  { key: 'Calligraphy', value: '캘리그라피' },
  { key: 'Modern', value: '현대서예' },
  { key: 'Munin', value: '문인화' },
] as const

/** 검토 중·돌려받은 작품은 작가당 이만큼까지 — DB 함수도 같은 수로 막는다 */
export const MAX_OPEN_SUBMISSIONS = 20
/** 서버가 받는 그림 파일 한도. 브라우저가 먼저 줄여 보낸다(Vercel 요청 한도 4.5MB 아래) */
export const ARTWORK_UPLOAD_MAX_BYTES = 4 * 1024 * 1024
/** 브라우저에서 줄일 긴 변 — 서버 저장 크기와 같다 */
export const ARTWORK_SHRINK_EDGE = 2400
export const ARTWORK_ACCEPT = 'image/jpeg,image/png,image/webp'

const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .nullable()
    .transform(value => {
      const trimmed = value?.trim() ?? ''
      return trimmed ? trimmed : null
    })
const size = z.number().finite().min(0.1).max(10000).nullable()

/** 작가가 적는 칸. 다른 키가 섞이면 거부한다(공개 여부·등급 같은 칸을 몰래 보내지 못하게) */
export const artworkFieldsSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    titleHanja: optionalText(200),
    titleEn: optionalText(200),
    style: optionalText(200),
    year: z
      .number()
      .int()
      .min(1000)
      .refine(value => value <= new Date().getUTCFullYear() + 1),
    width: size,
    height: size,
    description: optionalText(5000),
  })
  .strict()

export type ArtworkFieldsInput = z.input<typeof artworkFieldsSchema>
export type ArtworkFields = z.output<typeof artworkFieldsSchema>

/** DB 함수가 받는 snake_case 칸 */
export function artworkDbFields(fields: ArtworkFields) {
  return {
    title: fields.title,
    title_hanja: fields.titleHanja,
    title_en: fields.titleEn,
    style: fields.style,
    year_created: fields.year,
    width_cm: fields.width,
    height_cm: fields.height,
    description: fields.description,
  }
}

/** 작가 화면에 보이는 상태 — published 공개됨, pending 검토 중, returned 돌려받음 */
export type MyArtworkState = 'published' | 'pending' | 'returned'

export interface MyArtwork {
  id: string
  title: string
  titleHanja: string | null
  titleEn: string | null
  style: string | null
  year: number | null
  width: number | null
  height: number | null
  description: string | null
  state: MyArtworkState
  /** 돌려보낼 때 사무국이 적은 사유 */
  reviewNote: string | null
  /** 작은 그림 주소 — 검토 중 그림은 몇 분 동안만 열리는 주소다 */
  imageUrl: string | null
  /** 작가가 직접 올린 작품인지 — 사무국이 넣은 작품은 고치지 못한다 */
  ownUpload: boolean
}

export interface MyArtworkList {
  artworks: MyArtwork[]
  /** 공개 작가만 올릴 수 있다 */
  canUpload: boolean
  /** 검토 중·돌려받은 작품 수 */
  openCount: number
}

/** DB 함수가 올린 SQLSTATE → HTTP. 모르는 오류는 null(호출자가 500) */
export function artworkSubmissionFailure(
  error: { code?: string } | null | undefined
): { status: number; code: string } | null {
  switch (error?.code) {
    case 'P0002':
      return { status: 404, code: 'NOT_FOUND' }
    case '55000':
      return { status: 409, code: 'NOT_EDITABLE' }
    case 'AW001':
      return { status: 409, code: 'ARTIST_NOT_PUBLIC' }
    case 'AW002':
      return { status: 409, code: 'TOO_MANY_OPEN' }
    case '22023':
      return { status: 400, code: 'INVALID_FIELDS' }
    case '42501':
      return { status: 403, code: 'REVIEWER_NOT_ALLOWED' }
    default:
      return null
  }
}
