import { z } from 'zod'
import { DIVISIONS, ENTRY_FEES, SIZES } from '@/app/application/_components/application-data'
import {
  LONG,
  SHORT,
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
 * 대한민국 동양서예대전 온라인 출품원서 — Tally(68qAXP)를 대신한다. 질문은 협회 출품원서 양식
 * (Word·PDF)과 같다. 접수번호·제출일·서명은 사무국 칸이라 받지 않고, 접수 번호와 접수 시각·동의로 갈음한다.
 *
 * - 부문·규격은 출품원서 페이지 데이터(application-data.ts — 운영 및 심사 규정 제5조)에서 가져온다.
 *   양식 PDF 의 글자(한글서예·반절지)와 달라도 규정 글자를 쓴다.
 * - 출품 구분은 출품료 표(회원 및 회비 규정 제6조)의 등급에, 양식의 '공모작가'(등급 없음)를 더했다.
 * - 작품은 1~9점(출품료 표가 9번째 작품까지 정한다). 서체는 부문마다 달라 글로 받는다.
 * - 2점 이상은 부문을 달리할 수 있고 심사는 점마다 한다(공모요강) — 두 부문 이상을 고르면 작품마다
 *   그중 한 부문을 받고, 한 부문이면 모든 작품을 그 부문으로 채운다.
 * - 표구는 받지 않는다 — 공모전은 배접 후 미표구 작품만 접수한다(공모요강). 입선 이상의 표구는
 *   협회가 한다(회원 및 회비 규정 제8조). 초대작가는 공모 부문이 아니라 초대작가전 부문으로 내며,
 *   초대작가전은 직접 표구한 작품도 받는다(사무국 확인, 2026-11-29) — mountsOwnWork.
 * - 작품 반출도 받지 않는다 — 전시 종료일 철수 시간에 현장에서 찾아가는 것뿐이다(공모요강).
 * - 칸 오류는 첫 단계 이름만 남기므로(fieldErrors), 작품 칸 오류는 'works.<번호>.<칸>' 이름으로 따로 낸다.
 */

export const ENTRY_DIVISIONS = DIVISIONS.map(division => division.title)

/**
 * 공모작가(아직 작가 등급이 없는 출품인 — 양식 PDF·Airtable 의 이름) + 출품료 표의 등급.
 * 공모작가는 출품료 표에 없어 어림값을 내지 않는다(사무국 안내).
 */
export const FIRST_ENTRY = '공모작가'
export const ENTRY_GRADES = [FIRST_ENTRY, ...ENTRY_FEES.map(row => row.cells[0]!)] as const

/** 초대작가는 공모 부문이 아니라 제1전시실 초대작가전 부문으로 출품한다(공모요강) */
export const INVITED_GRADE = '초대작가'

/** 직접 표구한 작품을 받는가 — 공모전은 배접 후 미표구만, 초대작가전은 직접 표구도 받는다 */
export const mountsOwnWork = (grade: string): boolean => grade === INVITED_GRADE

export const OTHER_SIZE = '기타 규격'
export const ENTRY_SIZES = [...SIZES.map(size => size.name), OTHER_SIZE] as const

export const MAX_WORKS = 9

export interface EntryWork {
  division: string
  title: string
  script: string
  size: string
  sizeNote: string
  source: string
}

export const blankWork = (): EntryWork => ({
  division: '',
  title: '',
  script: '',
  size: '',
  sizeNote: '',
  source: '',
})

const WORK_TEXT = 200
const SOURCE_TEXT = 1000

/** 작품 칸 길이·값 검사는 entryCrossCheck 가 칸 이름별로 한다(여기서 막으면 'works' 하나로 뭉친다) */
const work = z.object({
  division: z.string(),
  title: z.string().trim(),
  script: z.string().trim(),
  size: z.string(),
  sizeNote: z.string().trim(),
  source: z.string().trim(),
})

export const workField = (index: number, field: keyof EntryWork) => `works.${index}.${field}`

/** 작품 칸 검사 — 화면과 접수 라우트가 같이 쓴다. 칸 이름은 workField(번호, 칸) */
export function entryCrossCheck(value: {
  divisions?: unknown
  works?: unknown
}): Record<string, string> {
  const errors: Record<string, string> = {}
  const divisions = Array.isArray(value.divisions) ? (value.divisions as string[]) : []
  const works = Array.isArray(value.works) ? (value.works as Partial<EntryWork>[]) : []
  works.slice(0, MAX_WORKS).forEach((item, i) => {
    const text = (key: keyof EntryWork) => String(item?.[key] ?? '').trim()
    // 한 부문이면 transform 이 채운다 — 두 부문 이상일 때만 작품마다 고른다
    if (divisions.length > 1) {
      if (!text('division')) errors[workField(i, 'division')] = 'required'
      else if (!divisions.includes(text('division'))) errors[workField(i, 'division')] = 'invalid'
    }
    if (!text('title')) errors[workField(i, 'title')] = 'required'
    else if (text('title').length > WORK_TEXT) errors[workField(i, 'title')] = 'invalid'
    if (!text('size')) errors[workField(i, 'size')] = 'required'
    else if (!(ENTRY_SIZES as readonly string[]).includes(text('size')))
      errors[workField(i, 'size')] = 'invalid'
    else if (text('size') === OTHER_SIZE && !text('sizeNote'))
      errors[workField(i, 'sizeNote')] = 'required'
    // 길이 초과는 그 칸 오류로 — 'works' 하나로 뭉치면 어느 칸인지 알 수 없다
    if (text('script').length > SHORT) errors[workField(i, 'script')] = 'invalid'
    // 기타 규격이 아니면 설명 칸은 숨겨지고 버려진다 — 보이지 않는 칸 오류로 막지 않는다
    if (text('size') === OTHER_SIZE && text('sizeNote').length > SHORT)
      errors[workField(i, 'sizeNote')] = 'invalid'
    if (text('source').length > SOURCE_TEXT) errors[workField(i, 'source')] = 'invalid'
  })
  return errors
}

export const entrySchema = z
  .object({
    divisions: choices(ENTRY_DIVISIONS),
    grade: z.enum(ENTRY_GRADES, { errorMap: () => ({ message: 'required' }) }),

    name: required(SHORT),
    nameHanja: optional(SHORT),
    penName: optional(SHORT),
    birthDate,
    phone,
    email,
    country: required(SHORT),
    address: required(300),
    career: optional(LONG),

    works: z.array(work).min(1, 'required').max(MAX_WORKS, 'invalid'),

    pledge: consent,
    consent,
    language,
    nickname: honeypot,
  })
  .superRefine((value, ctx) => {
    for (const [field, message] of Object.entries(entryCrossCheck(value)))
      ctx.addIssue({ code: 'custom', path: [field], message })
  })
  .transform(value => ({
    ...value,
    // 규격이 정해진 작품은 기타 규격 설명을 버린다
    // 한 부문이면 모든 작품이 그 부문이다
    works: value.works.map(item => ({
      ...item,
      division: value.divisions.length === 1 ? value.divisions[0]! : item.division,
      sizeNote: item.size === OTHER_SIZE ? item.sizeNote : '',
    })),
  }))

export type EntryInput = z.input<typeof entrySchema>
export type EntryApplication = z.output<typeof entrySchema>
export type EntryField = keyof EntryInput

/** 작품 칸 이름 — 단계 검사에서 작품 칸 오류를 그 단계 것으로 본다 */
export const WORK_FIELDS = Array.from({ length: MAX_WORKS }, (_, i) =>
  (['division', 'title', 'script', 'size', 'sizeNote', 'source'] as const).map(field =>
    workField(i, field)
  )
).flat()

export const ENTRY_STEPS = [
  ['divisions', 'grade'],
  ['name', 'nameHanja', 'penName', 'birthDate', 'phone', 'email', 'country', 'address', 'career'],
  ['works', ...WORK_FIELDS],
  ['pledge', 'consent'],
] as const

const won = (cell: string) => {
  const match = /(\d+)만원/.exec(cell)
  return match ? Number(match[1]) * 10_000 : null
}

/**
 * 출품료 어림값(원) — 회원 및 회비 규정 제6조: 첫 작품 + 2~9번째 작품. 공모작가는 표에 없어
 * 사무국 안내를 따른다(null). 표구비·도록비는 표구 방식과 회원 여부에 따라 달라 넣지 않는다.
 */
export function entryFee(grade: string, count: number): number | null {
  const row = ENTRY_FEES.find(r => r.cells[0] === grade)
  if (!row || count < 1) return null
  const first = won(row.cells[1] ?? '')
  const next = won(row.cells[2] ?? '')
  if (first === null || next === null) return null
  return first + next * (Math.min(count, MAX_WORKS) - 1)
}
