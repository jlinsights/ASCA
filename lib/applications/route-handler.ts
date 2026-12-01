import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import type { ZodType, ZodTypeDef } from 'zod'
import { archiveWriter } from '@/lib/archive/writer'
import { checkOrigin } from '@/lib/security/origin-check'
import { rateLimit } from '@/lib/security/rate-limit'
import { readJsonLimited } from '@/lib/security/read-json-limited'
import { log } from '@/lib/utils/logger'
import { fieldErrors } from './form-common'
import { mailConfig, type MailConfig } from './mail'
import type { SubmitResult } from './recommended-submit'

const headers = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })
const MAX_BODY = 64 * 1024

interface Options<T> {
  /** 로그·횟수 제한 이름 */
  name: string
  schema: ZodType<T, ZodTypeDef, unknown>
  /** 숨김 칸 이름 — 값이 있으면 성공처럼 답하고 버린다 */
  honeypot: string
  /** 첨부 파일이 없을 때 오류를 돌려줄 칸 */
  fileField: string
  /** db 는 부를 때 만든다 — 메일만 보내는 접수(출품원서)가 DB 키 없이도 돌게 */
  submit: (
    db: () => ReturnType<typeof archiveWriter>,
    mail: MailConfig,
    app: T
  ) => Promise<SubmitResult>
}

/**
 * 온라인 신청서 접수 라우트 공통 — Origin 검사 → 크기·횟수 제한 → 숨김 칸 → 화면과 같은 스키마로
 * 다시 검사 → 접수(저장·메일). 메일이 나가야 성공(201)이다. 로그에는 신청인 정보를 싣지 않는다.
 */
export function applicationRoute<T>(options: Options<T>) {
  return async function POST(request: NextRequest) {
    if (!checkOrigin(request).ok)
      return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
    if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY)
      return json({ error: 'Request too large', code: 'TOO_LARGE' }, 413)
    const limited = await rateLimit({
      maxRequests: 5,
      windowMs: 60 * 60_000,
      keyGenerator: req =>
        `application:${options.name}:${req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'}`,
    }).check(request)
    if (limited) return limited

    // 헤더는 빠지거나 거짓일 수 있다 — 실제로 읽은 바이트로 다시 막는다
    const read = await readJsonLimited(request, MAX_BODY)
    if (!read.ok && read.reason === 'too_large')
      return json({ error: 'Request too large', code: 'TOO_LARGE' }, 413)
    const body = (read.ok ? read.value : null) as Record<string, unknown> | null
    const trap = body?.[options.honeypot]
    if (typeof trap === 'string' && trap.length > 0)
      return json({ data: { applicationId: null } }, 201)

    const parsed = options.schema.safeParse(body)
    if (!parsed.success)
      return json(
        { error: 'Invalid application', code: 'INVALID', fields: fieldErrors(parsed.error) },
        422
      )

    const mail = mailConfig()
    if (!mail) {
      log.error(`${options.name} application mail not configured (BREVO_API_KEY)`)
      return json({ error: 'Applications unavailable', code: 'UNAVAILABLE' }, 503)
    }

    try {
      const result = await options.submit(archiveWriter, mail, parsed.data)
      if (result.ok) return json({ data: { applicationId: result.applicationId } }, 201)
      if (result.code === 'FILE_MISSING')
        return json(
          { error: 'Attachment missing', code: 'INVALID', fields: { [options.fileField]: 'file' } },
          422
        )
      log.error(`${options.name} application submit failed`, {
        code: result.code,
        applicationId: result.applicationId,
        cause: result.cause,
        reupload: result.reupload,
      })
      // 메일이 갔을 수 있다 — 출품인이 사무국에 확인할 때 댈 접수 번호를 함께 준다(거절·실패에는 주지 않는다)
      const receipt =
        result.code === 'MAIL_UNCERTAIN' && result.applicationId
          ? { applicationId: result.applicationId }
          : {}
      // 첨부를 올린 자리로 되돌리지 못했다 — 그대로 다시 보내면 '첨부 없음'이 되니 바로 다시 올리게 한다
      if (result.reupload)
        return json(
          {
            error: 'Attachment lost',
            code: result.code,
            ...receipt,
            fields: { [options.fileField]: 'file' },
          },
          422
        )
      return json({ error: 'Applications unavailable', code: result.code, ...receipt }, 502)
    } catch (error) {
      log.error(`${options.name} application submit crashed`, error)
      return json({ error: 'Applications unavailable', code: 'UNAVAILABLE' }, 503)
    }
  }
}
