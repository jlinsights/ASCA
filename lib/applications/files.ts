import 'server-only'
import { randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database.generated'
import { ATTACHMENT_BUCKET } from './form-common'

/** 온라인 신청서 첨부 PDF(비공개 버킷)와 접수 번호 */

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
