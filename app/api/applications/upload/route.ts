import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { archiveWriter } from '@/lib/archive/writer'
import { ATTACHMENT_BUCKET, ATTACHMENT_MAX_BYTES } from '@/lib/applications/form-common'
import { sweepStaleUploads } from '@/lib/applications/files'
import { checkOrigin } from '@/lib/security/origin-check'
import { rateLimit } from '@/lib/security/rate-limit'
import { readJsonLimited } from '@/lib/security/read-json-limited'
import { log } from '@/lib/utils/logger'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const headers = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })
/** 본문은 { size, type } 뿐이다 — 파일은 이 라우트를 거치지 않는다 */
const MAX_BODY = 1024

const requestSchema = z.object({
  size: z.number().int().positive(),
  type: z.string(),
})

/**
 * 온라인 신청서 첨부 PDF 업로드 주소 발급(추천·초대작가 포트폴리오, 위원 경력 증빙) — 파일은 서버를 거치지 않고 비공개 버킷으로 바로 올라간다
 * (Vercel 함수의 요청 크기 한도보다 크기 때문). 경로는 서버가 무작위로 정하고, 버킷이 PDF·10MB 를
 * 다시 막는다. 로그인 없이 쓰는 공개 신청서라 IP 당 횟수를 제한한다.
 */
export async function POST(request: NextRequest) {
  if (!checkOrigin(request).ok)
    return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
  // 다른 API 의 기본 키와 횟수가 섞이지 않게 업로드 전용 키를 쓴다
  const limited = await rateLimit({
    maxRequests: 10,
    windowMs: 60 * 60_000,
    keyGenerator: req =>
      `application:upload:${req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'}`,
  }).check(request)
  if (limited) return limited

  const read = await readJsonLimited(request, MAX_BODY)
  if (!read.ok && read.reason === 'too_large')
    return json({ error: 'Request too large', code: 'TOO_LARGE' }, 413)
  const parsed = requestSchema.safeParse(read.ok ? read.value : null)
  if (!parsed.success) return json({ error: 'Invalid request', code: 'INVALID_REQUEST' }, 400)
  if (parsed.data.type !== 'application/pdf')
    return json({ error: 'PDF only', code: 'PORTFOLIO_TYPE' }, 415)
  if (parsed.data.size > ATTACHMENT_MAX_BYTES)
    return json({ error: 'File too large', code: 'PORTFOLIO_TOO_LARGE' }, 413)

  try {
    const path = `applications/${randomUUID()}.pdf`
    const { data, error } = await archiveWriter()
      .storage.from(ATTACHMENT_BUCKET)
      .createSignedUploadUrl(path)
    if (error) throw error
    // 접수되지 않고 하루 지난 업로드를 정리한다 — 실패해도 업로드 주소 발급은 막지 않는다
    await sweepStaleUploads(archiveWriter()).catch(cause =>
      log.error('application upload sweep failed', cause)
    )
    return json({ data: { path: data.path, token: data.token } }, 201)
  } catch (error) {
    log.error('application attachment upload url failed', error)
    return json({ error: 'Upload unavailable', code: 'UPLOAD_UNAVAILABLE' }, 503)
  }
}
