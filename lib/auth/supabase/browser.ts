'use client'

import { createBrowserClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'

export function createAuthBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookieOptions: { secure: process.env.NODE_ENV === 'production' } }
  )
}

/** setSession 에 넘기는 가짜 refresh token — 고정 클라이언트가 진짜 refresh token 을 돌려 쓰지 못하게 한다 */
const NO_REFRESH = 'pinned-session-does-not-refresh'

/**
 * 하나의 액세스 토큰에 묶인, 메모리에만 있는 Auth 클라이언트.
 * 공용 브라우저 세션(쿠키)은 다른 탭에서 바뀔 수 있다 — 비밀번호 재설정은 확인한 그 토큰으로만 저장한다.
 * 저장하지 않고(persistSession false) 갱신하지 않는다(autoRefreshToken false, 가짜 refresh token).
 * 토큰이 만료돼 보이면 갱신 대신 오류를 돌려준다.
 */
export async function pinAuthSession(accessToken: string) {
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        // 공용 세션과 저장소 키를 나누지 않으면 Supabase 가 '같은 키의 클라이언트 여러 개' 경고를 낸다
        storageKey: 'asca-pinned-recovery',
      },
    }
  )
  const { error } = await client.auth.setSession({
    access_token: accessToken,
    refresh_token: NO_REFRESH,
  })
  return { auth: client.auth, error }
}
