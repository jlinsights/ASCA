import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { archiveWriter } from '@/lib/archive/writer'
import { auditTrail } from '@/lib/audit/audit-trail'
import { checkOrigin } from '@/lib/security/origin-check'
import { rateLimit } from '@/lib/security/rate-limit'
import { ARTIST_PROFILE_COLUMNS, artistProfileResponse } from '@/lib/profile/editor'
import {
  PORTRAIT_BUCKET,
  PORTRAIT_UPLOAD_MAX_BYTES,
  PortraitRejected,
  portraitPath,
  processPortrait,
} from '@/lib/profile/portrait'
import { profileFailure, profileJson as json, profileOwner } from '@/lib/profile/route-owner'
import { log } from '@/lib/utils/logger'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }
/** multipart 경계·필드 이름 몫 */
const FORM_OVERHEAD = 64 * 1024
/** 계정마다 — 공개 버킷에 파일이 쌓이므로 시간·하루 두 단계로 막는다 */
const PORTRAIT_RATE_LIMITS = [
  { prefix: 'artist-portrait', maxRequests: 5, windowMs: 60 * 60_000 },
  { prefix: 'artist-portrait-day', maxRequests: 20, windowMs: 24 * 60 * 60_000 },
] as const

/** 저장 응답을 잃었을 때 — 이 사진 주소가 저장된 것이 확인되는가(조회가 실패하면 확인되지 않은 것) */
async function savedPortrait(
  db: ReturnType<typeof archiveWriter>,
  id: string,
  accountId: string,
  url: string
): Promise<boolean> {
  const { data, error } = await db
    .from('artists')
    .select('profile_image')
    .eq('id', id)
    .eq('claimed_by_user_id', accountId)
    .maybeSingle()
  if (error) return false
  return data?.profile_image === url
}

/** 본문을 max 바이트까지만 읽는다. 넘으면 읽기를 멈추고 null */
async function readCapped(request: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!request.body) return new Uint8Array()
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > max) {
      await reader.cancel().catch(() => undefined)
      return null
    }
    chunks.push(value)
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}

/**
 * 작가 본인 프로필 사진 올리기 — 바로 바뀌고, 수정 이력에 전후 주소가 남아 사무국이 되돌릴 수 있다.
 * - 받은 파일은 다시 인코딩한다(메타데이터 제거, 긴 변 1200px webp).
 * - 공개 버킷이라 공개(visibility='public') 작가만 올린다 — 숨겨진 작가의 사진을 공개 주소로 두지 않는다.
 * - 올릴 때마다 새 파일 이름. 옛 파일은 지우지 않는다(되돌리면 옛 주소가 다시 쓰인다).
 * - 사진 주소는 서버가 만든 Storage 공개 주소만 쓴다 — 일반 저장 API 는 profileImage 를 받지 않는다.
 */
export async function POST(request: NextRequest, { params }: Context) {
  if (!checkOrigin(request).ok)
    return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
  try {
    const { id } = await params
    const account = await profileOwner(id)
    if (account instanceof NextResponse) return account
    const declared = Number(request.headers.get('content-length') ?? 0)
    if (declared > PORTRAIT_UPLOAD_MAX_BYTES + FORM_OVERHEAD)
      return json({ error: 'Image too large', code: 'PORTRAIT_TOO_LARGE' }, 413)
    for (const limit of PORTRAIT_RATE_LIMITS) {
      const limited = await rateLimit({
        ...limit,
        keyGenerator: () => `${limit.prefix}:${account.id}`,
      }).check(request)
      if (limited) return limited
    }

    const db = archiveWriter()
    const { data: artist, error: artistError } = await db
      .from('artists')
      .select('id,visibility')
      .eq('id', id)
      .eq('claimed_by_user_id', account.id)
      .maybeSingle()
    if (artistError) throw artistError
    if (!artist) return json({ error: 'Linked artist not found', code: 'NOT_FOUND' }, 404)
    if (artist.visibility !== 'public')
      return json({ error: 'Artist page is not public', code: 'PORTRAIT_NOT_PUBLIC' }, 409)

    // Content-Length 는 빠지거나 틀릴 수 있다 — 본문을 직접 세며 읽고 한도를 넘으면 그 자리에서 끊는다
    const body = await readCapped(request, PORTRAIT_UPLOAD_MAX_BYTES + FORM_OVERHEAD)
    if (!body) return json({ error: 'Image too large', code: 'PORTRAIT_TOO_LARGE' }, 413)
    const form = await new Request(request.url, {
      method: 'POST',
      headers: { 'content-type': request.headers.get('content-type') ?? '' },
      body,
    })
      .formData()
      .catch(() => null)
    const file = form?.get('file')
    if (!(file instanceof Blob) || file.size === 0)
      return json({ error: 'Image required', code: 'PORTRAIT_REQUIRED' }, 400)
    if (file.size > PORTRAIT_UPLOAD_MAX_BYTES)
      return json({ error: 'Image too large', code: 'PORTRAIT_TOO_LARGE' }, 413)

    const image = await processPortrait(Buffer.from(await file.arrayBuffer()))
    const path = portraitPath(id, `${Date.now()}-${randomUUID().slice(0, 8)}`)
    const bucket = db.storage.from(PORTRAIT_BUCKET)
    const stored = await bucket.upload(path, image, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    })
    if (stored.error) throw stored.error
    const url = bucket.getPublicUrl(path).data.publicUrl

    // 소유권 재확인·저장·이력 기록이 한 트랜잭션 — 실패하면 방금 올린 파일만 지운다
    const { data: revisionId, error: editError } = await db.rpc('apply_artist_profile_edit', {
      p_artist: id,
      p_account: account.id,
      p_patch: { profile_image: url },
    })
    if (editError) {
      // DB 가 거절한 오류(코드 있음)만 롤백이 확실하다 — 그때만 방금 올린 파일을 지운다
      if (editError.code) {
        const removed = await bucket.remove([path])
        if (removed.error)
          log.error('artist portrait cleanup failed', { path, error: removed.error })
        if (editError.code === 'P0002')
          return json({ error: 'Linked artist not found', code: 'NOT_FOUND' }, 404)
        throw editError
      }
      // 응답만 잃었다 — 저장이 확인되면 성공으로 이어 가고, 확인되지 않으면 파일은 남긴 채 실패를 알린다
      // (저장 중일 수도 있어 지우면 깨진 주소가 남을 수 있다. 남은 파일 정리는 #351)
      if (!(await savedPortrait(db, id, account.id, url))) throw editError
    }

    const { data, error } = await db
      .from('artists')
      .select(ARTIST_PROFILE_COLUMNS)
      .eq('id', id)
      .eq('claimed_by_user_id', account.id)
      .maybeSingle()
    if (error) throw error
    if (!data) return json({ error: 'Linked artist not found', code: 'NOT_FOUND' }, 404)
    await auditTrail.trackDataChange(account.id, 'update', 'artist_profile', id, undefined, {
      fields: ['profile_image'],
      revisionId,
    })
    return json({ data: artistProfileResponse(data) })
  } catch (error) {
    if (error instanceof PortraitRejected)
      return json({ error: 'Unsupported image', code: 'PORTRAIT_UNSUPPORTED' }, 415)
    log.error('artist portrait upload failed', error)
    return profileFailure(error)
  }
}
