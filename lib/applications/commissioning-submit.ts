import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database.generated'
import type { CommissioningApplication } from './commissioning-form'
import { commissioningSummary } from './commissioning-mail'
import {
  FILE_LINK_DAYS,
  attachmentExists,
  attachmentLink,
  claimAttachment,
  receiptId,
  releaseAttachment,
  restoreUploadCopy,
} from './files'
import { mailRejected, sendMail, type MailConfig } from './mail'
import type { SubmitResult } from './recommended-submit'

/**
 * 위원 위촉 지원 접수 — 위원 지원을 담는 표가 없어 사무국 메일 한 통이 접수다.
 * 메일이 나가지 않으면 실패로 돌려 신청인이 다시 보내거나 사무국에 연락하게 한다.
 */
export async function submitCommissioning(
  db: Db,
  mail: MailConfig,
  app: CommissioningApplication,
  now = new Date(),
  fetchImpl: typeof fetch = fetch
): Promise<SubmitResult> {
  if (app.attachmentPath && !(await attachmentExists(db, app.attachmentPath)))
    return { ok: false, code: 'FILE_MISSING' }

  const applicationId = receiptId('cm')
  const original = app.attachmentPath
  const claimed = original ? await claimAttachment(db, original, applicationId) : null
  if (original && !claimed) return { ok: false, code: 'STORE_FAILED' }
  const stored = claimed ? { ...app, attachmentPath: claimed } : app

  const release = async (cause: unknown): Promise<SubmitResult> => {
    const back = claimed && original ? await releaseAttachment(db, claimed, original) : true
    return { ok: false, code: 'MAIL_FAILED', cause, reupload: !back }
  }

  let content: Parameters<typeof sendMail>[1]
  try {
    const fileUrl = claimed
      ? await attachmentLink(db, claimed, app.attachmentName ?? 'attachment.pdf')
      : null
    content = commissioningSummary(stored, {
      applicationId,
      receivedAt: now,
      fileUrl,
      fileDays: FILE_LINK_DAYS,
    })
  } catch (cause) {
    // 보내기 전의 실패 — 메일은 가지 않았으니 첨부를 되돌린다
    return release(cause)
  }

  try {
    await sendMail(
      mail,
      content,
      { email: app.email, name: app.name },
      'committee-application',
      fetchImpl
    )
  } catch (cause) {
    if (!mailRejected(cause)) {
      // 메일이 이미 갔을 수 있다 — 받은 첨부는 남기고, 다시 보낼 수 있게 사본만 되돌린다
      const copied = claimed && original ? await restoreUploadCopy(db, claimed, original) : true
      return { ok: false, code: 'MAIL_UNCERTAIN', cause, applicationId, reupload: !copied }
    }
    return release(cause)
  }
  return { ok: true, applicationId }
}

type Db = SupabaseClient<Database>
