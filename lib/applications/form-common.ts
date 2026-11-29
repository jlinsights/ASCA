import { z } from 'zod'

/**
 * 온라인 신청서(추천·초대작가 신청, 위원 위촉 지원) 공통 규칙 — 화면과 접수 라우트가 같이 쓴다.
 *
 * - 해외 신청인을 위해 이름은 문자 종류를 묻지 않고, 전화는 국제 형식(+81 …)을 받으며,
 *   주소는 나라와 관계없이 한 칸으로 받는다.
 * - 오류는 코드(required·email·phone·date·consent·file·invalid·perRole)로 돌려주고, 화면이 언어별 문장으로 바꾼다.
 */

export const SHORT = 120
export const LONG = 4000

export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024
export const ATTACHMENT_BUCKET = 'application-files'
/** 업로드 경로 — 서버가 무작위 UUID 로 정한다. 다른 경로는 접수하지 않는다 */
export const ATTACHMENT_PATH = /^applications\/[0-9a-f-]{36}\.pdf$/

export const text = (max: number) => z.string().trim().max(max)
export const required = (max: number) => text(max).min(1, 'required')
export const optional = (max: number) =>
  text(max)
    .optional()
    .transform(value => (value ? value : undefined))

/** 숫자·공백·하이픈·괄호·맨 앞 + 만. 국내 010-… 와 국제 +81 … 모두 받는다 */
const PHONE = /^\+?[0-9][0-9\s\-()]{6,22}$/

export const email = z.string().trim().toLowerCase().email('email').max(SHORT)
export const phone = z.string().trim().regex(PHONE, 'phone')
export const birthDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'date')
  .refine(value => {
    const date = new Date(`${value}T00:00:00Z`)
    // 2023-02-30 처럼 달력에 없는 날은 Date 가 다음 달로 넘기므로 되돌려 같은지 본다
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value &&
      date.getUTCFullYear() >= 1900 &&
      date < new Date()
    )
  }, 'date')
export const attachmentPath = z.string().regex(ATTACHMENT_PATH, 'file')
export const consent = z.literal(true, { errorMap: () => ({ message: 'consent' }) })
export const language = z.enum(['ko', 'en', 'ja', 'zh'])
/** 사람에게는 보이지 않는 칸. 값이 있으면 자동 입력으로 본다 */
export const honeypot = z.string().max(0, 'bot').optional()

/** 한국어 보기 목록 중 하나 이상(중복 제거) */
export const choices = (allowed: readonly string[]) =>
  z
    .array(z.string())
    .min(1, 'required')
    .max(allowed.length)
    .refine(values => values.every(value => allowed.includes(value)), 'invalid')
    .transform(values => [...new Set(values)])

export type FieldErrors<K extends string = string> = Partial<Record<K, string>>

const KNOWN = new Set(['required', 'email', 'phone', 'date', 'consent', 'file', 'bot', 'perRole'])

/** zod 오류 → 칸별 첫 오류 코드 */
export function fieldErrors<K extends string = string>(error: z.ZodError): FieldErrors<K> {
  const errors: FieldErrors<K> = {}
  for (const issue of error.issues) {
    const field = issue.path[0] as K | undefined
    if (!field || errors[field]) continue
    errors[field] = KNOWN.has(issue.message)
      ? issue.message
      : issue.code === 'too_small' ||
          issue.code === 'invalid_type' ||
          issue.code === 'invalid_enum_value'
        ? 'required'
        : 'invalid'
  }
  return errors
}
