import { z } from 'zod'
import { ROLES } from '@/app/commissioning-application/_components/commissioning-data'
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
 * 대한민국 동양서예대전 위원 위촉 지원서 — 질문은 협회 지원서 양식(한글·PDF)과 같다.
 *
 * - 지원 위원과 자격은 운영 및 심사 규정 데이터(commissioning-data.ts 의 ROLES)에서 가져온다.
 *   자격 값은 '<위원>: <자격 원문>' 이라 위원이 달라도 겹치지 않는다.
 * - 구분(회원·작가·임원)은 양식의 체크 칸 그대로이고, 외부 전문가도 지원할 수 있어(지원서 안내)
 *   '외부 서예 전문가(비회원)' 를 더했다.
 * - 경력 증빙 PDF 는 선택이다(양식의 사진 칸은 받지 않는다).
 */

export const COMMITTEE_ROLES = ROLES.map(role => role.title)

export const qualificationValue = (role: string, qualification: string) =>
  `${role}: ${qualification}`

export const QUALIFICATIONS = ROLES.flatMap(role =>
  role.qualifications.map(qualification => qualificationValue(role.title, qualification))
)

export const AFFILIATIONS = [
  '일반회원',
  '평생회원',
  '청년작가',
  '일반작가',
  '추천작가',
  '초대작가',
  '지부장',
  '이사',
  '자문',
  '고문',
  '외부 서예 전문가(비회원)',
] as const

/** 칸 사이 조건 — 고른 자격은 고른 위원의 것이고 위원마다 하나 이상이어야 하며, 첨부에는 파일 이름이 있어야 한다 */
export function commissioningCrossCheck(value: {
  roles?: unknown
  qualifications?: unknown
  attachmentPath?: unknown
  attachmentName?: unknown
}): Record<string, string> {
  const errors: Record<string, string> = {}
  const roles = new Set(Array.isArray(value.roles) ? value.roles : [])
  const picked = Array.isArray(value.qualifications) ? (value.qualifications as unknown[]) : []
  if (picked.some(q => typeof q !== 'string' || !roles.has(q.split(':')[0] ?? '')))
    errors.qualifications = 'invalid'
  else if ([...roles].some(role => !picked.some(q => String(q).startsWith(`${role}:`))))
    errors.qualifications = 'perRole'
  if (value.attachmentPath && !value.attachmentName) errors.attachmentPath = 'file'
  return errors
}

export const commissioningSchema = z
  .object({
    roles: choices(COMMITTEE_ROLES),
    qualifications: choices(QUALIFICATIONS),
    affiliations: choices(AFFILIATIONS),

    name: required(SHORT),
    nameHanja: optional(SHORT),
    nameEn: optional(SHORT),
    penName: optional(SHORT),
    email,
    phone,
    birthDate,
    country: required(SHORT),
    address: required(300),

    position: required(200),
    career: required(LONG),
    website: optional(300),
    recommenderName: optional(SHORT),
    recommenderTitle: optional(SHORT),
    // 첨부는 선택이다 — 화면이 빈 문자열을 보내면 첨부 없음으로 본다
    attachmentPath: z.preprocess(v => (v === '' ? undefined : v), attachmentPath.optional()),
    attachmentName: optional(200),

    pledge: consent,
    consent,
    language,
    nickname: honeypot,
  })
  .superRefine((value, ctx) => {
    for (const [field, message] of Object.entries(commissioningCrossCheck(value)))
      ctx.addIssue({ code: 'custom', path: [field], message })
  })

export type CommissioningInput = z.input<typeof commissioningSchema>
export type CommissioningApplication = z.output<typeof commissioningSchema>
export type CommissioningField = keyof CommissioningInput

export const COMMISSIONING_STEPS = [
  ['roles', 'qualifications', 'affiliations'],
  ['name', 'nameHanja', 'nameEn', 'penName', 'email', 'phone', 'birthDate', 'country', 'address'],
  ['position', 'career', 'website', 'recommenderName', 'recommenderTitle', 'attachmentPath'],
  ['pledge', 'consent'],
] as const satisfies readonly (readonly CommissioningField[])[]
