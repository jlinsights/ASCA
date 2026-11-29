import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database.generated'
import type { ApplicationInsert } from './tally'
import type { RecommendedApplication } from './recommended-form'
import { recommendedSummary } from './recommended-mail'
import {
  FILE_LINK_DAYS,
  RECEIVED_RETENTION_MS,
  attachmentExists,
  attachmentLink,
  claimAttachment,
  receiptId,
  releaseAttachment,
  restoreUploadCopy,
} from './files'
import { mailRejected, sendMail, type MailConfig } from './mail'

/**
 * 추천·초대작가 온라인 신청 접수 — 신청함(artist_applications)에 넣고, 사무국에 요약 메일을 보낸다.
 *
 * - 신청함의 칸 계약은 Tally 웹훅과 같다(허용 칸만). 전화·생년월일·주소·납부정보·회원 경력은
 *   메일에만 싣는다.
 * - 접수 번호는 tally_response_id 칸에 'web…' 로, 출처는 tally_form_id='asca-web' 로 둔다.
 * - 첨부는 접수할 때 received/ 로 옮기고, 실패하면 되돌린다.
 * - 메일 결과가 불확실하면(시간 초과·연결 끊김) 행과 받은 첨부를 남긴다 — 이미 간 메일의 링크가
 *   깨지지 않게. 신청인은 실패 안내를 보고 다시 보낼 수 있다(접수 번호가 다른 중복이 생길 수 있다).
 * - Brevo 가 거절하면 넣은 행을 지운다. 사무국이 받지 못한 신청을 '접수됨'으로 남기지 않고,
 *   신청인은 같은 내용으로 다시 보낼 수 있다(첨부는 올린 자리로 되돌린다).
 */

export const WEB_FORM_ID = 'asca-web'

type Db = SupabaseClient<Database>

export function applicationRow(
  app: RecommendedApplication,
  id: string,
  now: Date,
  attachmentPath: string = app.portfolioPath
): ApplicationInsert {
  const awards = [
    app.awards,
    app.route === '일반선임' && app.requiredRecord
      ? `[일반선임 필수 실적]\n${app.requiredRecord}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n')
  return {
    tally_response_id: id,
    tally_form_id: WEB_FORM_ID,
    submitted_at: now.toISOString(),
    applicant_name: app.name,
    applicant_name_hanja: app.nameHanja ?? null,
    applicant_name_en: app.nameEn ?? null,
    pen_name: app.penName ?? null,
    applicant_email: app.email,
    requested_grade: app.grade === '추천작가' ? 'recommended' : 'invited',
    requested_grade_raw: app.grade,
    track: app.track === '전통부문' ? 'traditional' : 'contemporary',
    track_raw: app.track,
    genres: app.genres,
    route: app.route === '일반선임' ? 'regular' : 'special',
    route_raw: app.route,
    membership_raw: app.membership,
    special_basis_raw: app.route === '특별선임' ? (app.specialReason ?? null) : null,
    // 두 칸 모두 스키마가 LONG 으로 막는다 — 합친 값을 자르지 않는다(신청함 기록이 메일과 같아야 한다)
    awards_text: awards,
    attachment_path: attachmentPath,
  }
}

export type SubmitResult =
  | { ok: true; applicationId: string }
  | {
      ok: false
      /** MAIL_UNCERTAIN — 메일이 갔는지 모른다. 접수 기록·첨부는 남기고 신청인에게는 다시 보내게 한다 */
      code: 'FILE_MISSING' | 'STORE_FAILED' | 'MAIL_FAILED' | 'MAIL_UNCERTAIN'
      cause?: unknown
      applicationId?: string
      /** 첨부를 올린 자리로 되돌리지 못했다 — 다시 보내려면 신청인이 파일을 다시 올려야 한다 */
      reupload?: boolean
    }

export async function submitRecommended(
  db: Db,
  mail: MailConfig,
  app: RecommendedApplication,
  now = new Date(),
  fetchImpl: typeof fetch = fetch
): Promise<SubmitResult> {
  if (!(await attachmentExists(db, app.portfolioPath))) return { ok: false, code: 'FILE_MISSING' }

  const applicationId = receiptId('web')
  const claimed = await claimAttachment(db, app.portfolioPath, applicationId)
  if (!claimed) return { ok: false, code: 'STORE_FAILED' }
  const stored = { ...app, portfolioPath: claimed }

  // 첨부를 옮긴 뒤에는 예외도 여기서 받는다 — 라우트의 503 으로 빠지면 첨부가 received/ 에 남아
  // 신청인이 다시 보낼 때 '첨부 없음'이 된다
  const row = await insertApplication(db, applicationRow(app, applicationId, now, claimed))
  if (row.state === 'rejected') {
    const back = await releaseAttachment(db, claimed, app.portfolioPath)
    return { ok: false, code: 'STORE_FAILED', cause: row.cause, reupload: !back }
  }
  if (row.state === 'unknown') {
    // 행이 저장됐을 수 있다 — 행이 가리킬 received/ 첨부는 두고, 다시 보낼 수 있게 사본만 되돌린다
    const copied = await restoreUploadCopy(db, claimed, app.portfolioPath)
    return { ok: false, code: 'STORE_FAILED', cause: row.cause, applicationId, reupload: !copied }
  }

  const rowId = row.id
  // 접수 행을 지우고 첨부를 되돌린다. 행을 못 지우면 행이 가리키는 received/ 첨부를 그대로 둔다
  const rollback = async (cause: unknown): Promise<SubmitResult> => {
    const removed = await db
      .from('artist_applications')
      .delete()
      .eq('id', rowId)
      .then(
        result => result,
        (error: unknown) => ({ error })
      )
    if (removed.error) {
      // 행이 가리키는 received/ 첨부는 두고, 다시 보낼 수 있게 사본을 되돌린다
      const copied = await restoreUploadCopy(db, claimed, app.portfolioPath)
      return {
        ok: false,
        code: 'MAIL_FAILED',
        cause: removed.error,
        applicationId,
        reupload: !copied,
      }
    }
    const back = await releaseAttachment(db, claimed, app.portfolioPath)
    return { ok: false, code: 'MAIL_FAILED', cause, reupload: !back }
  }

  let content: Parameters<typeof sendMail>[1]
  try {
    const fileUrl = await attachmentLink(db, claimed, app.portfolioName)
    content = recommendedSummary(stored, {
      applicationId,
      receivedAt: now,
      fileUrl,
      fileDays: FILE_LINK_DAYS,
    })
  } catch (cause) {
    // 보내기 전의 실패 — 메일은 가지 않았으니 접수를 되돌린다
    return rollback(cause)
  }

  try {
    await sendMail(
      mail,
      content,
      { email: app.email, name: app.name },
      'artist-application',
      fetchImpl
    )
  } catch (cause) {
    if (!mailRejected(cause)) {
      // 메일이 이미 갔을 수 있다 — 접수 행과 받은 첨부는 남기고, 다시 보낼 수 있게 사본만 되돌린다
      const copied = await restoreUploadCopy(db, claimed, app.portfolioPath)
      return { ok: false, code: 'MAIL_UNCERTAIN', cause, applicationId, reupload: !copied }
    }
    return rollback(cause)
  }
  return { ok: true, applicationId }
}

/**
 * 크론용 — 보유기간(접수일로부터 1년, 개인정보처리방침 제7조)이 지난 온라인 신청 행을 지운다. 지운 개수.
 * 이 양식이 넣은 행(tally_form_id='asca-web')만 지운다 — Tally 웹훅으로 들어온 옛 행은 건드리지 않는다.
 */
export async function deleteExpiredWebApplications(
  db: SupabaseClient<Database>,
  now = new Date()
): Promise<number> {
  const cutoff = new Date(now.getTime() - RECEIVED_RETENTION_MS).toISOString()
  const { data, error } = await db
    .from('artist_applications')
    .delete()
    .eq('tally_form_id', WEB_FORM_ID)
    .lt('submitted_at', cutoff)
    .select('id')
  if (error) throw new Error(`application retention delete failed: ${error.message}`)
  return data?.length ?? 0
}

type InsertOutcome =
  | { state: 'stored'; id: string }
  | { state: 'rejected'; cause: unknown }
  | { state: 'unknown'; cause: unknown }

/**
 * 신청 행을 넣는다. DB 가 오류로 답하면 거절이다. 전송 오류(status 0·예외)면 저장됐을 수 있어 접수
 * 번호로 다시 찾는다 — 있으면 저장된 것, 없다고 확인되면 거절, 찾지도 못하면 모른다.
 */
async function insertApplication(
  db: SupabaseClient<Database>,
  insert: ApplicationInsert
): Promise<InsertOutcome> {
  let cause: unknown
  try {
    const { data, error, status } = await db
      .from('artist_applications')
      .insert(insert)
      .select('id')
      .single()
    if (data && !error) return { state: 'stored', id: data.id }
    // supabase-js 는 전송 오류를 던지지 않고 status 0 으로 돌려준다 — 그것만 응답 유실이다
    if (status !== 0) return { state: 'rejected', cause: error }
    cause = error
  } catch (thrown) {
    cause = thrown
  }
  {
    try {
      const { data, error } = await db
        .from('artist_applications')
        .select('id')
        .eq('tally_response_id', insert.tally_response_id)
        .maybeSingle()
      if (error) return { state: 'unknown', cause }
      return data ? { state: 'stored', id: data.id } : { state: 'rejected', cause }
    } catch {
      return { state: 'unknown', cause }
    }
  }
}
