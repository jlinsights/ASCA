import { NextRequest, NextResponse } from 'next/server'
import { archiveWriter } from '@/lib/archive/writer'
import { checkOrigin } from '@/lib/security/origin-check'
import { rateLimit } from '@/lib/security/rate-limit'
import { auditTrail } from '@/lib/audit/audit-trail'
import {
  ARTIST_PROFILE_COLUMNS,
  artistProfilePatch,
  artistProfileResponse,
  artistProfileUpdateSchema,
} from '@/lib/profile/editor'
import {
  profileFailure as failure,
  profileJson as json,
  profileOwner as owner,
} from '@/lib/profile/route-owner'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ id: string }> }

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
    return json({ data: artistProfileResponse(data) })
  } catch (error) {
    return failure(error)
  }
}

export async function PATCH(request: NextRequest, { params }: Context) {
  if (!checkOrigin(request).ok)
    return json({ error: 'Origin rejected', code: 'CSRF_ORIGIN_MISMATCH' }, 403)
  try {
    const { id } = await params
    const account = await owner(id)
    if (account instanceof NextResponse) return account
    const body = artistProfileUpdateSchema.safeParse(await request.json().catch(() => null))
    if (!body.success)
      return json(
        { error: 'Unsupported or invalid profile fields', code: 'INVALID_PROFILE_FIELDS' },
        400
      )
    const limited = await rateLimit({
      maxRequests: 60,
      windowMs: 60_000,
      keyGenerator: () => `artist-profile:${account.id}`,
    }).check(request)
    if (limited) return limited
    const patch = artistProfilePatch(body.data)
    const db = archiveWriter()
    // The DB function rechecks ownership, writes, and records a before/after revision in one
    // transaction, so a revoked mapping cannot use a stale account lookup.
    const { data: revisionId, error: editError } = await db.rpc('apply_artist_profile_edit', {
      p_artist: id,
      p_account: account.id,
      p_patch: patch,
    })
    if (editError?.code === 'P0002')
      return json({ error: 'Linked artist not found', code: 'NOT_FOUND' }, 404)
    if (editError) throw editError
    const { data, error } = await db
      .from('artists')
      .select(ARTIST_PROFILE_COLUMNS)
      .eq('id', id)
      .eq('claimed_by_user_id', account.id)
      .maybeSingle()
    if (error) throw error
    if (!data) return json({ error: 'Linked artist not found', code: 'NOT_FOUND' }, 404)
    // Record the actor and changed columns without copying biographies or birth dates into logs.
    await auditTrail.trackDataChange(account.id, 'update', 'artist_profile', id, undefined, {
      fields: Object.keys(patch),
      revisionId,
    })
    return json({ data: artistProfileResponse(data) })
  } catch (error) {
    return failure(error)
  }
}
