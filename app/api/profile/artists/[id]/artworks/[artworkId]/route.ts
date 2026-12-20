import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { archiveWriter } from '@/lib/archive/writer'
import { auditTrail } from '@/lib/audit/audit-trail'
import { checkOrigin } from '@/lib/security/origin-check'
import { rateLimit } from '@/lib/security/rate-limit'
import { readCappedForm } from '@/lib/http/capped-form'
import {
  ARTWORK_UPLOAD_MAX_BYTES,
  artworkDbFields,
  artworkSubmissionFailure,
} from '@/lib/artworks/self-upload'
import {
  ArtworkImageRejected,
  SUBMISSION_BUCKET,
  imageRecord,
  processArtworkImage,
  storedImagePaths,
  submissionImagePaths,
} from '@/lib/artworks/self-upload-image'
import {
  ARTWORK_UPLOAD_RATE_LIMITS,
  listMyArtworks,
  ownedArtist,
  parseArtworkFields,
  removeSubmissionImages,
} from '@/lib/artworks/self-upload-server'
import { profileFailure, profileJson as json, profileOwner } from '@/lib/profile/route-owner'
import { log } from '@/lib/utils/logger'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60
type Context = { params: Promise<{ id: string; artworkId: string }> }

const artworkIdSchema = z.string().uuid()

/** 검토 중·돌려받은 작품 고치기 — 다시 검토 중이 된다. 그림(file)은 바꿀 때만 보낸다 */
export async function PATCH(request: NextRequest, { params }: Context) {
  if (!checkOrigin(request).ok)
    return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
  const uploaded: string[] = []
  let db: ReturnType<typeof archiveWriter> | undefined
  try {
    const { id, artworkId } = await params
    const account = await profileOwner(id)
    if (account instanceof NextResponse) return account
    if (!artworkIdSchema.safeParse(artworkId).success)
      return json({ error: 'Invalid artwork ID', code: 'NOT_FOUND' }, 404)

    const read = await readCappedForm(request, ARTWORK_UPLOAD_MAX_BYTES)
    if (!read.ok)
      return read.reason === 'too-large'
        ? json({ error: 'Image too large', code: 'IMAGE_TOO_LARGE' }, 413)
        : json({ error: 'Invalid form', code: 'INVALID_FIELDS' }, 400)
    const fields = parseArtworkFields(read.form)
    if (!fields) return json({ error: 'Invalid artwork fields', code: 'INVALID_FIELDS' }, 400)
    const file = read.form.get('file')
    const replacing = file instanceof Blob && file.size > 0
    if (file !== null && !replacing)
      return json({ error: 'Invalid image', code: 'IMAGE_REQUIRED' }, 400)
    if (replacing && file.size > ARTWORK_UPLOAD_MAX_BYTES)
      return json({ error: 'Image too large', code: 'IMAGE_TOO_LARGE' }, 413)
    // 그림을 바꿀 때만 올리기 한도를 센다 — 글만 고치는 것은 막지 않는다(분당 30회만)
    const limits = replacing
      ? ARTWORK_UPLOAD_RATE_LIMITS
      : ([{ prefix: 'artist-artwork-edit', maxRequests: 30, windowMs: 60_000 }] as const)
    for (const limit of limits) {
      const limited = await rateLimit({
        ...limit,
        keyGenerator: () => `${limit.prefix}:${account.id}`,
      }).check(request)
      if (limited) return limited
    }

    db = archiveWriter()
    let image: ReturnType<typeof imageRecord> | null = null
    if (replacing) {
      const processed = await processArtworkImage(Buffer.from(await file.arrayBuffer()))
      const paths = submissionImagePaths(id, `${Date.now()}-${randomUUID().slice(0, 8)}`)
      const bucket = db.storage.from(SUBMISSION_BUCKET)
      for (const [path, data] of [
        [paths.main, processed.main],
        [paths.thumb, processed.thumb],
      ] as const) {
        const stored = await bucket.upload(path, data, { contentType: 'image/webp', upsert: false })
        if (stored.error) throw stored.error
        uploaded.push(path)
      }
      image = imageRecord(SUBMISSION_BUCKET, paths, processed)
    }

    const { data: previous, error } = await db.rpc('update_artist_artwork', {
      p_account: account.id,
      p_artwork: artworkId,
      p_fields: artworkDbFields(fields),
      ...(image ? { p_image: image } : {}),
    })
    if (error) {
      if (error.code) {
        await removeSubmissionImages(db, uploaded)
        uploaded.length = 0
        const failure = artworkSubmissionFailure(error)
        if (failure) return json({ error: failure.code, code: failure.code }, failure.status)
      } else uploaded.length = 0
      throw error
    }
    uploaded.length = 0
    // 바꾸기 전 그림 — 이제 아무 작품도 가리키지 않는다
    await removeSubmissionImages(db, storedImagePaths(previous, SUBMISSION_BUCKET))
    await auditTrail.trackDataChange(account.id, 'update', 'artist_artwork', artworkId, null, {
      state: 'pending',
      image: Boolean(image),
    })
    const artist = await ownedArtist(db, id, account.id)
    return json({ data: await listMyArtworks(db, id, artist?.visibility === 'public') })
  } catch (error) {
    if (db && uploaded.length) await removeSubmissionImages(db, uploaded)
    if (error instanceof ArtworkImageRejected)
      return json({ error: 'Unsupported image', code: 'IMAGE_UNSUPPORTED' }, 415)
    log.error('artist artwork update failed', error)
    return profileFailure(error)
  }
}

/** 검토 중·돌려받은 작품 거두기(지우기). 공개된 작품은 지우지 못한다 */
export async function DELETE(request: NextRequest, { params }: Context) {
  if (!checkOrigin(request).ok)
    return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
  try {
    const { id, artworkId } = await params
    const account = await profileOwner(id)
    if (account instanceof NextResponse) return account
    if (!artworkIdSchema.safeParse(artworkId).success)
      return json({ error: 'Invalid artwork ID', code: 'NOT_FOUND' }, 404)
    const limited = await rateLimit({
      maxRequests: 30,
      windowMs: 60_000,
      keyGenerator: () => `artist-artwork-edit:${account.id}`,
    }).check(request)
    if (limited) return limited

    const db = archiveWriter()
    const { data: previous, error } = await db.rpc('withdraw_artist_artwork', {
      p_account: account.id,
      p_artwork: artworkId,
    })
    if (error) {
      const failure = artworkSubmissionFailure(error)
      if (failure) return json({ error: failure.code, code: failure.code }, failure.status)
      throw error
    }
    await removeSubmissionImages(db, storedImagePaths(previous, SUBMISSION_BUCKET))
    await auditTrail.trackDataChange(account.id, 'delete', 'artist_artwork', artworkId, null, null)
    const artist = await ownedArtist(db, id, account.id)
    return json({ data: await listMyArtworks(db, id, artist?.visibility === 'public') })
  } catch (error) {
    log.error('artist artwork withdraw failed', error)
    return profileFailure(error)
  }
}
