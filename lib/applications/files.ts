import 'server-only'
import { randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database.generated'
import { ATTACHMENT_BUCKET } from './form-common'

/**
 * 온라인 신청서 첨부 PDF(비공개 버킷)와 접수 번호.
 *
 * - 신청인은 applications/<UUID>.pdf 로 올린다. 접수되면 received/<접수 번호>.pdf 로 옮긴다.
 * - 그래서 applications/ 에 남은 파일은 접수되지 않은 것이다 — 하루가 지난 것을 지운다
 *   (sweepStaleUploads: 매일 크론 /api/cron/application-files, 업로드 주소 발급 때도 한 번).
 * - received/ 는 보유기간(접수일로부터 1년, 개인정보처리방침 제7조)이 지나면 같은 크론이 지운다.
 */

type Db = SupabaseClient<Database>

export const FILE_LINK_DAYS = 30

const ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'

/** 접수 번호 — 앞글자 + 무작위 20글자(영문·숫자). artist_applications 의 형식 검사와 맞다 */
export function receiptId(prefix: 'web' | 'cm' | 'ep'): string {
  const bytes = randomBytes(20)
  return `${prefix}${Array.from(bytes, byte => ALNUM[byte % ALNUM.length]).join('')}`
}

/**
 * 올린 PDF 가 버킷에 있는지 — 경로 형식은 스키마가 이미 확인했다. 조회 오류는 던진다(장애를 '파일
 * 없음'으로 바꿔 신청인에게 다시 올리라고 하지 않게 — 라우트가 503 으로 답한다).
 */
export async function attachmentExists(db: Db, path: string): Promise<boolean> {
  const [folder, name] = path.split('/')
  const { data, error } = await db.storage
    .from(ATTACHMENT_BUCKET)
    .list(folder, { search: name, limit: 1 })
  if (error) throw new Error(`attachment lookup failed: ${error.message}`)
  return Boolean(data?.some(object => object.name === name))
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
/** 접수 첨부 보유기간 — 접수일로부터 1년(개인정보처리방침 제7조) */
export const RECEIVED_RETENTION_MS = 365 * 24 * 60 * 60 * 1000
const SWEEP_BATCH = 100

/** 접수된 첨부의 경로 — 접수 번호로 짓는다. 다시 보내도 겹치지 않고, 사무국이 접수 번호로 찾는다 */
export const receivedPath = (receipt: string) => `${RECEIVED_PREFIX}${receipt}.pdf`

/** 접수된 첨부를 received/<접수 번호>.pdf 로 옮긴다. 옮긴 경로를 돌려주고, 실패하면 null */
export async function claimAttachment(
  db: Db,
  path: string,
  receipt: string
): Promise<string | null> {
  const to = receivedPath(receipt)
  const { error } = await db.storage.from(ATTACHMENT_BUCKET).move(path, to)
  return error ? null : to
}

/** 접수가 실패하면 첨부를 올린 자리로 되돌린다 — 신청인이 같은 파일로 다시 보낼 수 있게. 되돌렸는지 */
export async function releaseAttachment(
  db: Db,
  claimed: string,
  original: string
): Promise<boolean> {
  const { error } = await db.storage.from(ATTACHMENT_BUCKET).move(claimed, original)
  return !error
}

/**
 * 메일 결과가 불확실할 때 — received/ 의 파일(이미 보냈을 수 있는 링크)은 두고, 신청인이 다시 보낼 수
 * 있게 올린 자리에 사본을 만든다. 다시 보내면 새 접수 번호로 옮겨지고, 아니면 하루 뒤 정리된다.
 * 사본을 만들었는지 돌려준다 — 못 만들면 신청인이 다시 올려야 한다.
 */
export async function restoreUploadCopy(
  db: Db,
  claimed: string,
  original: string
): Promise<boolean> {
  const { error } = await db.storage.from(ATTACHMENT_BUCKET).copy(claimed, original)
  return !error
}

/**
 * folder 에서 maxAgeMs 보다 오래된 파일을 지운다(한 번에 오래된 것부터 SWEEP_BATCH 개). 지운 개수.
 * 저장소 오류는 던진다 — 크론이 '0개 지움' 성공으로 숨기지 않게(업로드 경로는 잡아서 기록만 한다).
 */
async function sweepFolder(db: Db, prefix: string, maxAgeMs: number, now: Date): Promise<number> {
  const bucket = db.storage.from(ATTACHMENT_BUCKET)
  const { data, error } = await bucket.list(prefix.slice(0, -1), {
    limit: SWEEP_BATCH,
    sortBy: { column: 'created_at', order: 'asc' },
  })
  if (error || !data) throw new Error(`${prefix} sweep list failed: ${error?.message ?? 'no data'}`)
  const expired = data
    .filter(object => object.created_at && now.getTime() - Date.parse(object.created_at) > maxAgeMs)
    .map(object => prefix + object.name)
  if (expired.length === 0) return 0
  const removed = await bucket.remove(expired)
  if (removed.error) throw new Error(`${prefix} sweep remove failed: ${removed.error.message}`)
  return expired.length
}

/** 하루가 지나도록 접수되지 않은 업로드를 지운다. 지운 개수 */
export const sweepStaleUploads = (db: Db, now = new Date()): Promise<number> =>
  sweepFolder(db, UPLOAD_PREFIX, STALE_UPLOAD_MS, now)

async function sweepAll(sweep: () => Promise<number>, deadline: number): Promise<number> {
  let total = 0
  while (Date.now() < deadline) {
    const removed = await sweep()
    total += removed
    if (removed < SWEEP_BATCH) break
  }
  return total
}

/** 크론용 — 오래된 업로드가 남지 않을 때까지(또는 시간 예산까지) 묶음으로 지운다. 지운 개수 */
export const sweepAllStaleUploads = (
  db: Db,
  now = new Date(),
  deadline = Date.now() + 60_000
): Promise<number> => sweepAll(() => sweepStaleUploads(db, now), deadline)

/**
 * 크론용 — 보유기간(RECEIVED_RETENTION_MS, 개인정보처리방침 제7조)이 지난 접수 첨부를 지운다. 지운 개수.
 * 기준은 저장소의 created_at(올린 시각 — 옮겨도 그대로)이라 접수일보다 최대 하루 이르다.
 */
export const sweepAllExpiredReceived = (
  db: Db,
  now = new Date(),
  deadline = Date.now() + 60_000
): Promise<number> =>
  sweepAll(() => sweepFolder(db, RECEIVED_PREFIX, RECEIVED_RETENTION_MS, now), deadline)
