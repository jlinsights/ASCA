import { z } from 'zod'
import { getArtistFilterOptions } from '@/app/artists/_components/artist-filter-options'
import type { Language } from '@/lib/i18n/types'
import {
  LONG,
  SHORT,
  attachmentPath,
  birthDate,
  choices,
  consent,
  email,
  honeypot,
  language,
  optional,
  phone,
  required,
} from './form-common'

/**
 * 추천·초대작가 온라인 신청서 — 화면(recommended-form.tsx)과 접수 라우트가 같은 규칙으로 검사한다.
 *
 * - 질문은 Tally 신청서(w59jeo)와 같다. 보기 값은 한국어 원문이고, 화면은 rc.form.* 키로 라벨만
 *   바꾸며 저장·메일은 원문을 쓴다.
 * - 세부 분야는 작가 분야 데이터(artist-filter-options 의 specialty)에서 가져온다. 전통·현대는
 *   '신청 부문'이 따로 묻기 때문에 분야 보기에서 뺀다.
 * - 일반선임은 필수 실적을, 특별선임은 신청 사유를 적는다(Tally 의 "해당 없음" 대신 조건부 칸).
 */

export const GRADES = ['추천작가', '초대작가'] as const
export const ROUTES = ['일반선임', '특별선임'] as const
export const TRACKS = ['전통부문', '현대부문'] as const
export const MEMBERSHIPS = [
  '청년작가 정회원',
  '일반작가 정회원',
  '추천작가 정회원',
  '초대작가 이상 정회원',
  '정회원 아님 (미가입·준회원·특별회원·명예회원 등)',
] as const

const TRACK_SPECIALTIES = new Set(['전통서예', '현대서예'])

export function genreOptions(language: Language) {
  return getArtistFilterOptions('specialty', language).filter(
    option => !TRACK_SPECIALTIES.has(option.value)
  )
}

export const GENRES = genreOptions('ko').map(option => option.value)

/**
 * 칸 사이 조건 — 일반선임은 필수 실적, 특별선임은 신청 사유. 화면은 다른 칸이 비어 있어도 단계마다
 * 이 검사를 따로 돌린다(zod superRefine 은 다른 칸이 틀리면 돌지 않는다).
 */
export function recommendedCrossCheck(value: {
  route?: unknown
  requiredRecord?: unknown
  specialReason?: unknown
}): Record<string, string> {
  const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0
  const errors: Record<string, string> = {}
  if (value.route === '일반선임' && !filled(value.requiredRecord))
    errors.requiredRecord = 'required'
  if (value.route === '특별선임' && !filled(value.specialReason)) errors.specialReason = 'required'
  return errors
}

export const recommendedSchema = z
  .object({
    grade: z.enum(GRADES),
    route: z.enum(ROUTES),
    track: z.enum(TRACKS),
    genres: choices(GENRES),
    membership: z.enum(MEMBERSHIPS),
    /** 가입일·정회원 활동 기간·추천작가 선임일·연회비 납부 연도·평생회원 여부. 비정회원은 '해당 없음' */
    memberHistory: required(1000),

    name: required(SHORT),
    nameHanja: optional(SHORT),
    nameEn: optional(SHORT),
    penName: optional(SHORT),
    email,
    phone,
    birthDate,
    country: required(SHORT),
    address: required(300),

    awards: required(LONG),
    requiredRecord: optional(LONG),
    specialReason: optional(LONG),
    payment: optional(1000),
    portfolioPath: attachmentPath,
    portfolioName: required(200),

    consent,
    language,
    website: honeypot,
  })
  .superRefine((value, ctx) => {
    for (const [field, message] of Object.entries(recommendedCrossCheck(value)))
      ctx.addIssue({ code: 'custom', path: [field], message })
  })

export type RecommendedInput = z.input<typeof recommendedSchema>
export type RecommendedApplication = z.output<typeof recommendedSchema>
export type RecommendedField = keyof RecommendedInput

/** 단계마다 검사할 칸 — 화면이 '다음'을 누를 때 이 칸들의 오류만 본다 */
export const RECOMMENDED_STEPS = [
  ['grade', 'route', 'track', 'genres', 'membership', 'memberHistory'],
  ['name', 'nameHanja', 'nameEn', 'penName', 'email', 'phone', 'birthDate', 'country', 'address'],
  ['awards', 'requiredRecord', 'specialReason', 'payment', 'portfolioPath'],
  ['consent'],
] as const satisfies readonly (readonly RecommendedField[])[]
