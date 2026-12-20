import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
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
type Context = { params: Promise<{ id: string }> }

/** 내 작품 목록 — 공개된 작품과 검토 중·돌려받은 작품 */
export async function GET(_request: NextRequest, { params }: Context) {
  try {
    const { id } = await params
    const account = await profileOwner(id)
    if (account instanceof NextResponse) return account
    const db = archiveWriter()
    const artist = await ownedArtist(db, id, account.id)
    if (!artist) return json({ error: 'Linked artist not found', code: 'NOT_FOUND' }, 404)
    return json({ data: await listMyArtworks(db, id, artist.visibility === 'public') })
  } catch (error) {
    log.error('artist artwork list failed', error)
    return profileFailure(error)
  }
}

/**
 * 새 작품 올리기 — 그림(file)과 칸(data, JSON 글). 바로 공개하지 않는다: 그림은 비공개 버킷에 두고
 * 작품은 '검토 중'으로 남는다. 사무국이 승인하면 공개된다.
 */
export async function POST(request: NextRequest, { params }: Context) {
  if (!checkOrigin(request).ok)
    return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
  const uploaded: string[] = []
  let db: ReturnType<typeof archiveWriter> | undefined
  try {
    const { id } = await params
    const account = await profileOwner(id)
    if (account instanceof NextResponse) return account
    for (const limit of ARTWORK_UPLOAD_RATE_LIMITS) {
      const limited = await rateLimit({
        ...limit,
        keyGenerator: () => `${limit.prefix}:${account.id}`,
      }).check(request)
      if (limited) return limited
    }

    db = archiveWriter()
    const artist = await ownedArtist(db, id, account.id)
    if (!artist) return json({ error: 'Linked artist not found', code: 'NOT_FOUND' }, 404)
    if (artist.visibility !== 'public')
      return json({ error: 'Artist page is not public', code: 'ARTIST_NOT_PUBLIC' }, 409)

    const read = await readCappedForm(request, ARTWORK_UPLOAD_MAX_BYTES)
    if (!read.ok)
      return read.reason === 'too-large'
        ? json({ error: 'Image too large', code: 'IMAGE_TOO_LARGE' }, 413)
        : json({ error: 'Invalid form', code: 'INVALID_FIELDS' }, 400)
    const fields = parseArtworkFields(read.form)
    if (!fields) return json({ error: 'Invalid artwork fields', code: 'INVALID_FIELDS' }, 400)
    const file = read.form.get('file')
    if (!(file instanceof Blob) || file.size === 0)
      return json({ error: 'Image required', code: 'IMAGE_REQUIRED' }, 400)
    if (file.size > ARTWORK_UPLOAD_MAX_BYTES)
      return json({ error: 'Image too large', code: 'IMAGE_TOO_LARGE' }, 413)

    const image = await processArtworkImage(Buffer.from(await file.arrayBuffer()))
    const paths = submissionImagePaths(id, `${Date.now()}-${randomUUID().slice(0, 8)}`)
    const bucket = db.storage.from(SUBMISSION_BUCKET)
    for (const [path, data] of [
      [paths.main, image.main],
      [paths.thumb, image.thumb],
    ] as const) {
      const stored = await bucket.upload(path, data, { contentType: 'image/webp', upsert: false })
      if (stored.error) throw stored.error
      uploaded.push(path)
    }

    const { data: artworkId, error } = await db.rpc('submit_artist_artwork', {
      p_account: account.id,
      p_artist: id,
      p_fields: artworkDbFields(fields),
      p_image: imageRecord(SUBMISSION_BUCKET, paths, image),
    })
    if (error) {
      // DB 가 거절한 오류(코드 있음)만 롤백이 확실하다 — 그때만 방금 올린 그림을 지운다
      if (error.code) {
        await removeSubmissionImages(db, uploaded)
        uploaded.length = 0
        const failure = artworkSubmissionFailure(error)
        if (failure) return json({ error: failure.code, code: failure.code }, failure.status)
      } else uploaded.length = 0
      throw error
    }
    await auditTrail.trackDataChange(
      account.id,
      'create',
      'artist_artwork',
      String(artworkId),
      null,
      {
        state: 'pending',
      }
    )
    return json({ data: await listMyArtworks(db, id, true), artworkId }, 201)
  } catch (error) {
    if (db && uploaded.length) await removeSubmissionImages(db, uploaded)
    if (error instanceof ArtworkImageRejected)
      return json({ error: 'Unsupported image', code: 'IMAGE_UNSUPPORTED' }, 415)
    log.error('artist artwork upload failed', error)
    return profileFailure(error)
  }
}
