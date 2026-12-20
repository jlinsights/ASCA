import { randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { archiveIdentity, archiveWriter } from '@/lib/archive/writer'
import { auditTrail } from '@/lib/audit/audit-trail'
import { checkOrigin } from '@/lib/security/origin-check'
import { rateLimit } from '@/lib/security/rate-limit'
import { artworkSubmissionFailure } from '@/lib/artworks/self-upload'
import {
  PUBLIC_ARTWORK_BUCKET,
  SUBMISSION_BUCKET,
  imageRecord,
  publicImagePaths,
  storedImagePaths,
} from '@/lib/artworks/self-upload-image'
import { removeSubmissionImages } from '@/lib/artworks/self-upload-server'
import { log } from '@/lib/utils/logger'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60
type Context = { params: Promise<{ id: string }> }
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('approve') }).strict(),
  z.object({ action: z.literal('return'), note: z.string().trim().min(1).max(1000) }).strict(),
])

type Db = ReturnType<typeof archiveWriter>

/** artworks.images.main — 객체일 때만 */
function mainImage(images: unknown): Record<string, unknown> | null {
  const main = images && typeof images === 'object' ? (images as { main?: unknown }).main : null
  return main && typeof main === 'object' ? (main as Record<string, unknown>) : null
}

/** 비공개 버킷의 그림을 공개 버킷의 새 경로로 옮긴다(원본은 승인 뒤에 지운다) */
async function copyToPublic(db: Db, artworkId: string, main: Record<string, unknown>) {
  const [fromMain, fromThumb, ...extra] = storedImagePaths(main, SUBMISSION_BUCKET)
  const width = Number(main.width)
  const height = Number(main.height)
  if (!fromMain || !fromThumb || extra.length > 0 || !(width > 0) || !(height > 0))
    throw new Error('submission image missing')
  const to = publicImagePaths(artworkId, randomBytes(8).toString('hex'))
  const uploaded: string[] = []
  try {
    for (const [source, target] of [
      [fromMain, to.main],
      [fromThumb, to.thumb],
    ] as const) {
      const { data, error } = await db.storage.from(SUBMISSION_BUCKET).download(source)
      if (error || !data) throw error ?? new Error('download failed')
      const stored = await db.storage
        .from(PUBLIC_ARTWORK_BUCKET)
        .upload(target, Buffer.from(await data.arrayBuffer()), {
          contentType: 'image/webp',
          cacheControl: '31536000',
          upsert: false,
        })
      if (stored.error) throw stored.error
      uploaded.push(target)
    }
  } catch (error) {
    await removePublic(db, uploaded)
    throw error
  }
  return { record: imageRecord(PUBLIC_ARTWORK_BUCKET, to, { width, height }), uploaded }
}

async function removePublic(db: Db, paths: string[]) {
  if (!paths.length) return
  const removed = await db.storage.from(PUBLIC_ARTWORK_BUCKET).remove(paths)
  if (removed.error) log.error('approved artwork cleanup failed', { count: paths.length })
}

// 작가 작품 검토 — 승인하면 공개, 돌려보내면 사유와 함께 작가에게 돌아간다
export async function POST(request: NextRequest, { params }: Context) {
  if (!checkOrigin(request).ok)
    return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
  const identity = await archiveIdentity()
  if (!identity) return json({ error: 'Authentication required', code: 'UNAUTHORIZED' }, 401)
  if (!identity.admin) return json({ error: 'Admin only', code: 'FORBIDDEN' }, 403)
  const { id } = await params
  if (!z.string().uuid().safeParse(id).success)
    return json({ error: 'Invalid artwork ID', code: 'NOT_FOUND' }, 404)
  const body = bodySchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return json({ error: 'Invalid action', code: 'INVALID_ACTION' }, 400)
  const limited = await rateLimit({
    maxRequests: 60,
    windowMs: 60_000,
    keyGenerator: () => `artwork-review:${identity.userId}`,
  }).check(request)
  if (limited) return limited

  try {
    const db = archiveWriter()
    if (body.data.action === 'return') {
      const { error } = await db.rpc('return_artwork_submission', {
        p_artwork: id,
        p_admin: identity.userId,
        p_note: body.data.note,
      })
      if (error) {
        const failure = artworkSubmissionFailure(error)
        if (failure) return json({ error: failure.code, code: failure.code }, failure.status)
        throw error
      }
      await auditTrail.trackDataChange(identity.userId, 'update', 'artist_artwork', id, null, {
        state: 'returned',
      })
      return json({ data: { id, state: 'returned' } })
    }

    // 승인 — 검토 대기인지 먼저 보고, 그림을 공개 버킷으로 옮긴 뒤 DB 함수가 공개한다
    const { data: submission, error: readError } = await db
      .from('artwork_submissions')
      .select('state')
      .eq('artwork_id', id)
      .maybeSingle()
    if (readError) throw readError
    if (!submission) return json({ error: 'NOT_FOUND', code: 'NOT_FOUND' }, 404)
    if (submission.state !== 'pending')
      return json({ error: 'NOT_EDITABLE', code: 'NOT_EDITABLE' }, 409)
    const { data: artwork, error: artworkError } = await db
      .from('artworks')
      .select('images')
      .eq('id', id)
      .maybeSingle()
    if (artworkError) throw artworkError
    const main = mainImage(artwork?.images)
    if (!main) return json({ error: 'NOT_FOUND', code: 'NOT_FOUND' }, 404)

    const copied = await copyToPublic(db, id, main)
    const { data: previous, error } = await db.rpc('approve_artwork_submission', {
      p_artwork: id,
      p_admin: identity.userId,
      p_image: copied.record,
    })
    if (error) {
      // DB 가 거절했을 때만 방금 옮긴 공개 그림을 지운다(응답만 잃었으면 승인됐을 수 있다)
      if (error.code) await removePublic(db, copied.uploaded)
      const failure = artworkSubmissionFailure(error)
      if (failure) return json({ error: failure.code, code: failure.code }, failure.status)
      throw error
    }
    await removeSubmissionImages(db, storedImagePaths(previous, SUBMISSION_BUCKET))
    await auditTrail.trackDataChange(identity.userId, 'update', 'artist_artwork', id, null, {
      state: 'approved',
    })
    return json({ data: { id, state: 'approved' } })
  } catch (error) {
    log.error('artwork submission review failed', error)
    return json({ error: 'Review failed', code: 'SUBMISSIONS_UNAVAILABLE' }, 500)
  }
}
