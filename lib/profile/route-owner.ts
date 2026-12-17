import 'server-only'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getAccount } from '@/lib/auth/server'
import { AccountAuthError } from '@/lib/auth/supabase/errors'

// 작가 본인 프로필 라우트(/api/profile/artists/[id]/*) 공통 — 응답 머리글·소유권 확인·오류 응답

const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
export const profileJson = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers })

/** 로그인했고 이 작가와 연결된 계정만 — 관리자도 본인 편집 경로의 소유권 확인을 건너뛰지 않는다 */
export async function profileOwner(id: string) {
  const account = await getAccount()
  if (!account) return profileJson({ error: 'Authentication required', code: 'UNAUTHORIZED' }, 401)
  if (!z.string().uuid().safeParse(id).success)
    return profileJson({ error: 'Invalid artist ID', code: 'INVALID_ARTIST_ID' }, 400)
  if (!account.artistIds.includes(id))
    return profileJson({ error: 'Artist is not linked to this account', code: 'FORBIDDEN' }, 403)
  return account
}

export function profileFailure(error: unknown) {
  if (error instanceof AccountAuthError)
    return profileJson({ error: error.code, code: error.code }, error.status)
  return profileJson({ error: 'Profile operation failed', code: 'PROFILE_UNAVAILABLE' }, 500)
}
