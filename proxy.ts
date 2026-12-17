import { NextRequest, NextResponse } from 'next/server'
import { checkOrigin } from '@/lib/security/origin-check'
import { auditLogger } from '@/lib/security/audit-logger'
import { refreshSupabaseSession } from '@/lib/auth/supabase/session'
import { decideLocale, markFirstVisit, rememberLocale } from '@/lib/i18n/locale-proxy'

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
const PROTECTED =
  /^\/(?:profile|admin|members|exhibitions\/create|artworks\/upload)(?:\/|$)|^\/contests\/[^/]+\/apply(?:\/|$)/

export async function proxy(request: NextRequest) {
  if (
    MUTATING_METHODS.has(request.method) &&
    !request.nextUrl.pathname.startsWith('/api/webhooks/')
  ) {
    const result = checkOrigin(request)
    if (!result.ok) {
      auditLogger.logCSRFOriginMismatch(request, result)
      return NextResponse.json(
        { success: false, error: 'CSRF origin validation failed', code: 'CSRF_ORIGIN_MISMATCH' },
        { status: 403 }
      )
    }
  }
  // Exchange the PKCE code before getUser can clear an expired session and its verifier.
  if (request.method === 'GET' && request.nextUrl.pathname === '/auth/callback') {
    const response = NextResponse.next()
    response.headers.set('Cache-Control', 'private, no-store')
    response.headers.append('Vary', 'Cookie')
    return response
  }
  // 언어 주소(/en·/ja·/zh) — lib/i18n/locale-routing.ts. 로그인 검사는 접두사를 뗀 경로로 한다
  const locale = decideLocale(request)
  try {
    const { user, applySession } = await refreshSupabaseSession(
      request,
      locale.kind === 'rewrite' ? { rewrite: locale.rewrite, language: locale.language } : {}
    )
    // 쿠키에 따라 갈리는 응답이라 applySession 이 private, no-store + Vary: Cookie 를 단다
    if (locale.kind === 'redirect') {
      const redirect = applySession(NextResponse.redirect(locale.location, 307))
      return locale.firstVisit ? markFirstVisit(redirect) : redirect
    }
    if (!user && PROTECTED.test(locale.path)) {
      const url = new URL('/sign-in', request.url)
      url.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search)
      return applySession(NextResponse.redirect(url))
    }
    // 언어 주소로 들어온 방문자는 그 언어를 기억한다 — 본문의 한국어 주소 링크를 눌러도 같은 언어에 머문다
    const response = applySession()
    return locale.kind === 'rewrite' ? rememberLocale(request, response, locale.language) : response
  } catch {
    return NextResponse.json(
      { error: 'AUTH_UNAVAILABLE' },
      {
        status: 503,
        headers: { 'Cache-Control': 'private, no-store' },
      }
    )
  }
}

export const config = {
  matcher: [
    // 정적 파일은 미들웨어(세션 갱신·언어 판정)를 거치지 않는다 — avif·txt·xml 이 빠져 이미지마다 함수가 돌았다(2026-12-17 봇 급증)
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|avif|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|pdf|txt|xml|md|mp4|webm|mp3|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
