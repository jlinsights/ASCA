import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { getAccount } from '@/lib/auth/server'
import { AccountAuthError } from '@/lib/auth/supabase/errors'
import { archiveWriter } from '@/lib/archive/writer'
import { checkOrigin } from '@/lib/security/origin-check'
import { rateLimit } from '@/lib/security/rate-limit'
import { auditTrail } from '@/lib/audit/audit-trail'
import { PORTRAIT_BUCKET } from '@/lib/profile/portrait'
import { MAX_PHOTO_BYTES, PhotoError, preparePortrait } from '@/lib/profile/photo.server'
import { artworkImageUrl } from '@/lib/api/artwork-image'
import {
  ARTIST_PROFILE_COLUMNS,
  artistProfilePatch,
  artistProfileResponse,
  artistProfileUpdateSchema,
} from '@/lib/profile/editor'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ id: string }> }
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })

async function owner(id: string) {
  const account = await getAccount()
  if (!account) return json({ error: 'Authentication required', code: 'UNAUTHORIZED' }, 401)
  if (!z.string().uuid().safeParse(id).success)
    return json({ error: 'Invalid artist ID', code: 'INVALID_ARTIST_ID' }, 400)
  // Administrators have no ownership bypass in the self-service editor.
  if (!account.artistIds.includes(id))
    return json({ error: 'Artist is not linked to this account', code: 'FORBIDDEN' }, 403)
  return account
}

function failure(error: unknown) {
  if (error instanceof AccountAuthError)
    return json({ error: error.code, code: error.code }, error.status)
  return json({ error: 'Profile operation failed', code: 'PROFILE_UNAVAILABLE' }, 500)
}

async function editorResponse(row: Parameters<typeof artistProfileResponse>[0]) {
  const works = await archiveWriter()
    .from('artworks')
    .select('id,title,images')
    .eq('artist_id', row.id)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(1000)
  if (works.error) throw works.error
  const choices = (works.data ?? []).map(work => ({
    id: work.id,
    title: work.title,
    imageUrl: artworkImageUrl(work.images),
  }))
  if (row.featured_artwork_id && !choices.some(work => work.id === row.featured_artwork_id)) {
    const current = await archiveWriter()
      .from('artworks')
      .select('id,title,images')
      .eq('artist_id', row.id)
      .eq('status', 'published')
      .eq('id', row.featured_artwork_id)
      .maybeSingle()
    if (current.error) throw current.error
    if (current.data)
      choices.unshift({
        id: current.data.id,
        title: current.data.title,
        imageUrl: artworkImageUrl(current.data.images),
      })
  }
  return { ...artistProfileResponse(row), publishedWorks: choices }
}

export async function GET(_request: NextRequest, { params }: Context) {
  try {
    const { id } = await params
    const account = await owner(id)
    if (account instanceof NextResponse) return account
    const { data, error } = await archiveWriter()
      .from('artists')
      .select(ARTIST_PROFILE_COLUMNS)
      .eq('id', id)
      .eq('claimed_by_user_id', account.id)
      .maybeSingle()
    if (error) throw error
    if (!data) return json({ error: 'Linked artist not found', code: 'NOT_FOUND' }, 404)
    return json({ data: await editorResponse(data) })
  } catch (error) {
    return failure(error)
  }
}

export async function PATCH(request: NextRequest, { params }: Context) {
  if (!checkOrigin(request).ok)
    return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
  let uploaded: string | undefined
  let committed = false
  let writeUncertain = false
  try {
    const { id } = await params
    const account = await owner(id)
    if (account instanceof NextResponse) return account
    const limited = await rateLimit({
      maxRequests: 30,
      windowMs: 60_000,
      keyGenerator: () => `artist-profile:${account.id}`,
    }).check(request)
    if (limited) return limited
    // Bound the actual stream, including chunked bodies, before parsing multipart data.
    const reader = request.body?.getReader()
    const chunks: Uint8Array[] = []
    let bytes = 0
    if (reader)
      for (;;) {
        const part = await reader.read()
        if (part.done) break
        bytes += part.value.byteLength
        if (bytes > MAX_PHOTO_BYTES + 150_000) {
          await reader.cancel()
          return json({ code: 'PHOTO_TOO_LARGE' }, 413)
        }
        chunks.push(part.value)
      }
    const raw = Buffer.concat(chunks)
    let input: unknown
    let photo: File | undefined
    if (request.headers.get('content-type')?.startsWith('multipart/form-data')) {
      const form = await new Response(raw, {
        headers: { 'Content-Type': request.headers.get('content-type')! },
      }).formData()
      if (
        [...form.keys()].some(key => !['profile', 'photo'].includes(key)) ||
        form.getAll('profile').length !== 1 ||
        form.getAll('photo').length !== 1
      )
        return json({ code: 'INVALID_PROFILE_FIELDS' }, 400)
      input = JSON.parse(String(form.get('profile')))
      const file = form.get('photo')
      if (!file || typeof file === 'string') return json({ code: 'INVALID_PHOTO' }, 400)
      photo = file
    } else {
      input = JSON.parse(raw.toString('utf8') || 'null')
    }
    const body = artistProfileUpdateSchema.safeParse(input)
    if (!body.success)
      return json(
        { error: 'Unsupported or invalid profile fields', code: 'INVALID_PROFILE_FIELDS' },
        400
      )
    if (photo && body.data.removePhoto) return json({ code: 'INVALID_PROFILE_FIELDS' }, 400)
    // Use the stored nationality to choose the native-name column; the request cannot set it.
    const owned = await archiveWriter()
      .from('artists')
      .select('id,nationality')
      .eq('id', id)
      .eq('claimed_by_user_id', account.id)
      .maybeSingle()
    if (owned.error) throw owned.error
    if (!owned.data) return json({ code: 'NOT_FOUND' }, 404)
    const patch = artistProfilePatch(body.data, owned.data.nationality)
    if (body.data.featuredArtworkId) {
      const work = await archiveWriter()
        .from('artworks')
        .select('id')
        .eq('id', body.data.featuredArtworkId)
        .eq('artist_id', id)
        .eq('status', 'published')
        .maybeSingle()
      if (work.error) throw work.error
      if (!work.data) return json({ code: 'INVALID_FEATURED_WORK' }, 400)
    }
    if (photo) {
      // Ownership was checked above and the atomic write checks it again after Storage use.
      const pixels = await preparePortrait(photo)
      uploaded = `member-portraits/${id}/${randomUUID()}.webp`
      const upload = await archiveWriter()
        .storage.from(PORTRAIT_BUCKET)
        .upload(uploaded, pixels, { contentType: 'image/webp', upsert: false, cacheControl: '0' })
      if (upload.error) throw upload.error
      patch.profile_image = null
      patch.profile_image_path = uploaded
    }
    const db = archiveWriter()
    writeUncertain = true
    // #141 records the exact changed values transactionally. The wrapper also locks/rechecks
    // claimed_by_user_id = account.id and the version before performing that write.
    const { data: revisionId, error: editError } = await db.rpc(
      'apply_member_artist_profile_edit',
      {
        p_artist: id,
        p_account: account.id,
        p_patch: patch,
        // SQL accepts NULL; Supabase's generated RPC argument type omits that nullability.
        p_expected_updated_at: (body.data.expectedUpdatedAt ?? null)!,
        p_check_version: body.data.expectedUpdatedAt !== undefined,
      }
    )
    if (editError?.code === '23505') {
      writeUncertain = false
      return json({ code: 'SLUG_TAKEN' }, 409)
    }
    if (editError?.code === 'PT409' || editError?.code === '40001' || editError?.code === 'P0002') {
      writeUncertain = false
      return json(
        { code: editError.code === 'P0002' ? 'NOT_FOUND' : 'PROFILE_CONFLICT' },
        editError.code === 'P0002' ? 404 : 409
      )
    }
    if (editError) throw editError
    writeUncertain = false
    committed = true
    const { data, error } = await db
      .from('artists')
      .select(ARTIST_PROFILE_COLUMNS)
      .eq('id', id)
      .eq('claimed_by_user_id', account.id)
      .maybeSingle()
    if (error) throw error
    if (!data)
      return json(
        { error: 'The profile changed or ownership was revoked', code: 'PROFILE_CONFLICT' },
        409
      )
    // Record the actor and changed columns without copying biographies or birth dates into logs.
    await auditTrail.trackDataChange(account.id, 'update', 'artist_profile', id, undefined, {
      fields: Object.keys(patch),
      revisionId,
    })
    revalidatePath('/artists', 'layout')
    revalidatePath('/profile')
    return json({ data: await editorResponse(data) })
  } catch (error) {
    if (error instanceof PhotoError) return json({ code: 'INVALID_PHOTO' }, 400)
    if (error instanceof SyntaxError || error instanceof TypeError)
      return json({ code: 'INVALID_PROFILE_FIELDS' }, 400)
    return failure(error)
  } finally {
    // A lost UPDATE response may already have committed. Preserve that private object;
    // deleting it could break a successfully saved profile. Only known uncommitted uploads qualify.
    if (uploaded && !committed && !writeUncertain) {
      try {
        await archiveWriter().storage.from(PORTRAIT_BUCKET).remove([uploaded])
      } catch {
        /* Unreferenced objects remain private; cleanup must not mask the original response. */
      }
    }
  }
}
