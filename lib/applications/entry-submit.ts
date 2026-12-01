import 'server-only'
import type { EntryApplication } from './entry-form'
import { entrySummary } from './entry-mail'
import { receiptId } from './files'
import { mailRejected, sendMail, type MailConfig } from './mail'
import type { SubmitResult } from './recommended-submit'

/**
 * 출품원서 접수 — 출품을 담는 표가 없어 사무국 메일 한 통이 접수다(첨부 없음: 작품은 우편·방문으로 낸다).
 * Brevo 가 거절(4xx)하면 실패, 5xx·시간 초과처럼 이미 갔을 수 있으면 접수 번호와 함께 '불확실'로 돌려준다.
 */
export async function submitEntry(
  mail: MailConfig,
  app: EntryApplication,
  now = new Date(),
  fetchImpl: typeof fetch = fetch
): Promise<SubmitResult> {
  const applicationId = receiptId('ep')
  let content: ReturnType<typeof entrySummary>
  try {
    content = entrySummary(app, { applicationId, receivedAt: now })
  } catch (cause) {
    return { ok: false, code: 'MAIL_FAILED', cause }
  }
  try {
    await sendMail(
      mail,
      content,
      { email: app.email, name: app.name },
      'entry-application',
      fetchImpl
    )
  } catch (cause) {
    if (!mailRejected(cause)) return { ok: false, code: 'MAIL_UNCERTAIN', cause, applicationId }
    return { ok: false, code: 'MAIL_FAILED', cause }
  }
  return { ok: true, applicationId }
}
