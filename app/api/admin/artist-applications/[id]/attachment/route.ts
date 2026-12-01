import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { archiveIdentity, archiveWriter } from '@/lib/archive/writer'
import { ATTACHMENT_BUCKET } from '@/lib/applications/form-common'
import { auditTrail } from '@/lib/audit/audit-trail'
import { rateLimit } from '@/lib/security/rate-limit'
import { log } from '@/lib/utils/logger'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ id: string }> }
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })

/** 서명 링크는 이 요청에서 바로 쓰고 버린다 — 메일 링크(30일)와 달리 짧게 둔다 */
const LINK_SECONDS = 5 * 60

// 온라인 신청서 첨부 PDF 를 사무국이 다시 받는다. 접수 메일의 링크가 만료돼도 신청함에서 연다.
// MFA 관리자만, 비공개 버킷의 짧은 서명 링크로 보내고, 누가 어느 신청의 첨부를 열었는지 남긴다.
export async function GET(request: NextRequest, { params }: Context) {
  const identity = await archiveIdentity()
  if (!identity) return json({ error: 'Authentication required', code: 'UNAUTHORIZED' }, 401)
  if (!identity.admin) return json({ error: 'Admin only', code: 'FORBIDDEN' }, 403)
  const { id } = await params
  if (!z.string().uuid().safeParse(id).success)
    return json({ error: 'Invalid application ID', code: 'INVALID_APPLICATION_ID' }, 400)
  const limited = await rateLimit({
    maxRequests: 30,
    windowMs: 60_000,
    keyGenerator: () => `artist-application-attachment:${identity.userId}`,
  }).check(request)
  if (limited) return limited

  try {
    const db = archiveWriter()
    const { data, error } = await db
      .from('artist_applications')
      .select('attachment_path')
      .eq('id', id)
      .maybeSingle()
    if (error) throw error
    if (!data) return json({ error: 'Application not found', code: 'NOT_FOUND' }, 404)
    const path = (data as { attachment_path: string | null }).attachment_path
    if (!path) return json({ error: 'No attachment', code: 'NO_ATTACHMENT' }, 404)

    const fileName = path.split('/').pop() ?? 'attachment.pdf'
    const signed = await db.storage
      .from(ATTACHMENT_BUCKET)
      .createSignedUrl(path, LINK_SECONDS, { download: fileName })
    if (signed.error || !signed.data?.signedUrl) throw signed.error ?? new Error('NO_SIGNED_URL')

    await auditTrail.trackAccess(identity.userId, 'artist_application_attachment', id, true)
    return NextResponse.redirect(signed.data.signedUrl, { status: 302, headers })
  } catch (error) {
    log.error('artist application attachment link failed', error)
    return json({ error: 'Attachment unavailable', code: 'UNAVAILABLE' }, 503)
  }
}
