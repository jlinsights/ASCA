import 'server-only'
import { randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database.generated'
import { ATTACHMENT_BUCKET } from './form-common'

/**
 * 온라인 신청서 첨부 PDF(비공개 버킷)와 접수 번호.
 *
 * - 신청인은 applications/<UUID>.pdf 로 올린다. 접수되면 received/<UUID>.pdf 로 옮긴다.
 * - 그래서 applications/ 에 남은 파일은 접수되지 않은 것이다 — 업로드 주소를 발급할 때마다
 *   하루가 지난 것부터 지운다(sweepStaleUploads). 크론을 따로 두지 않는다.
 */

type Db = SupabaseClient<Database>

export const FILE_LINK_DAYS = 30

const ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'

/** 접수 번호 — 앞글자 + 무작위 20글자(영문·숫자). artist_applications 의 형식 검사와 맞다 */
export function receiptId(prefix: 'web' | 'cm'): string {
  const bytes = randomBytes(20)
  return `${prefix}${Array.from(bytes, byte => ALNUM[byte % ALNUM.length]).join('')}`
}

/** 올린 PDF 가 버킷에 있는지 — 경로 형식은 스키마가 이미 확인했다 */
export async function attachmentExists(db: Db, path: string): Promise<boolean> {
  const [folder, name] = path.split('/')
  const { data, error } = await db.storage
    .from(ATTACHMENT_BUCKET)
    .list(folder, { search: name, limit: 1 })
  return !error && Boolean(data?.some(object => object.name === name))
}

/** 사무국용 기간 한정 다운로드 링크. 실패하면 null(메일에 경로를 대신 적는다) */
export async function attachmentLink(db: Db, path: string, fileName: string) {
  const { data, error } = await db.storage
    .from(ATTACHMENT_BUCKET)
    .createSignedUrl(path, FILE_LINK_DAYS * 24 * 60 * 60, { download: fileName })
  return error ? null : data.signedUrl
}

const UPLOAD_PREFIX = 'applications/'
const RECEIVED_PREFIX = 'received/'
export const STALE_UPLOAD_MS = 24 * 60 * 60 * 1000
const SWEEP_BATCH = 100

/** 접수된 첨부의 경로 — applications/<UUID>.pdf → received/<UUID>.pdf */
export const receivedPath = (path: string) => RECEIVED_PREFIX + path.slice(UPLOAD_PREFIX.length)

/** 접수된 첨부를 received/ 로 옮긴다. 옮긴 경로를 돌려주고, 실패하면 null */
export async function claimAttachment(db: Db, path: string): Promise<string | null> {
  const to = receivedPath(path)
  const { error } = await db.storage.from(ATTACHMENT_BUCKET).move(path, to)
  return error ? null : to
}

/** 접수가 실패하면 첨부를 올린 자리로 되돌린다 — 신청인이 같은 파일로 다시 보낼 수 있게 */
export async function releaseAttachment(db: Db, claimed: string): Promise<void> {
  await db.storage
    .from(ATTACHMENT_BUCKET)
    .move(claimed, UPLOAD_PREFIX + claimed.slice(RECEIVED_PREFIX.length))
}

/**
 * 메일 결과가 불확실할 때 — received/ 의 파일(이미 보냈을 수 있는 링크)은 두고, 신청인이 다시 보낼 수
 * 있게 올린 자리에 사본을 만든다. 사본은 다시 보내지 않으면 하루 뒤 정리된다.
 */
export async function restoreUploadCopy(db: Db, claimed: string): Promise<void> {
  await db.storage
    .from(ATTACHMENT_BUCKET)
    .copy(claimed, UPLOAD_PREFIX + claimed.slice(RECEIVED_PREFIX.length))
}

/** 하루가 지나도록 접수되지 않은 업로드를 지운다(한 번에 오래된 것부터 SWEEP_BATCH 개). 지운 개수 */
export async function sweepStaleUploads(db: Db, now = new Date()): Promise<number> {
  const bucket = db.storage.from(ATTACHMENT_BUCKET)
  const { data, error } = await bucket.list(UPLOAD_PREFIX.slice(0, -1), {
    limit: SWEEP_BATCH,
    sortBy: { column: 'created_at', order: 'asc' },
  })
  if (error || !data) return 0
  const stale = data
    .filter(
      object => object.created_at && now.getTime() - Date.parse(object.created_at) > STALE_UPLOAD_MS
    )
    .map(object => UPLOAD_PREFIX + object.name)
  if (stale.length === 0) return 0
  const removed = await bucket.remove(stale)
  return removed.error ? 0 : stale.length
}
