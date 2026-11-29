import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getAccount } from '@/lib/auth/server'
import { isSuperUser } from '@/lib/auth/supabase/roles'
import { AccountAuthError } from '@/lib/auth/supabase/errors'
import { createClient } from '@/lib/supabase/server'
import { checkOrigin } from '@/lib/security/origin-check'
import { auditTrail } from '@/lib/audit/audit-trail'

export const dynamic = 'force-dynamic'
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })
const linkSchema = z.object({
  artistId: z.string().uuid(),
  accountId: z.string().uuid().nullable(),
  expectedAccountId: z.string().min(1).max(128).nullable(),
}).strict()

async function authorize() {
  const account = await getAccount()
  if (!account) return json({ error: 'UNAUTHORIZED' }, 401)
  if (!isSuperUser(account)) return json({ error: 'SUPER_USER_MFA_REQUIRED' }, 403)
  return account
}
function failure(error: unknown) {
  return json({ error: error instanceof AccountAuthError ? error.code : 'LINK_UNAVAILABLE' },
    error instanceof AccountAuthError ? error.status : 503)
}

export async function GET(request: NextRequest) {
  try {
    const account = await authorize()
    if (account instanceof NextResponse) return account
    const client = await createClient()
    const artistId = request.nextUrl.searchParams.get('artistId')
    if (artistId) {
      if (!z.string().uuid().safeParse(artistId).success) return json({ error: 'INVALID_ARTIST' }, 400)
      const { data, error } = await client.rpc('admin_artist_link', { p_artist_id: artistId })
      if (error) throw error
      return data?.length ? json({ accountId: data[0].account_id }) : json({ error: 'NOT_FOUND' }, 404)
    }
    const email = z.string().trim().email().max(254).safeParse(request.nextUrl.searchParams.get('email'))
    if (!email.success) return json({ error: 'INVALID_EMAIL' }, 400)
    const { data, error } = await client.rpc('admin_find_accounts', { p_email: email.data })
    if (error) throw error
    return json({ data })
  } catch (error) { return failure(error) }
}

export async function PATCH(request: NextRequest) {
  if (!checkOrigin(request).ok) return json({ error: 'CSRF_ORIGIN_MISMATCH' }, 403)
  try {
    const account = await authorize()
    if (account instanceof NextResponse) return account
    const body = linkSchema.safeParse(await request.json().catch(() => null))
    if (!body.success) return json({ error: 'INVALID_LINK' }, 400)
    const client = await createClient()
    const { data, error } = await client.rpc('admin_set_artist_link', {
      p_artist_id: body.data.artistId,
      p_account_id: body.data.accountId,
      p_expected_account_id: body.data.expectedAccountId,
    })
    if (error?.code === '22023' || error?.code === '23514') return json({ error: 'INVALID_ACCOUNT' }, 400)
    if (error) throw error
    if (!data) return json({ error: 'LINK_CHANGED_RELOAD' }, 409)
    await auditTrail.trackDataChange(account.id, 'update', 'artist_account_link', body.data.artistId,
      undefined, { fields: ['claimed_by_user_id'] })
    return json({ success: true })
  } catch (error) { return failure(error) }
}
