'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from 'react'

/**
 * Cloudflare Turnstile — 가입·로그인·비밀번호 찾기·확인 메일 재발송의 봇 차단.
 *
 * 가입은 브라우저가 Supabase Auth API 를 직접 부르므로 화면의 숨은 칸으로는 막을 수 없다. Supabase
 * Attack Protection 에서 CAPTCHA(Turnstile)를 켜면 Auth 서버가 토큰을 검사한다.
 * 사이트 키(NEXT_PUBLIC_TURNSTILE_SITE_KEY)가 없으면 위젯을 그리지 않고 토큰도 보내지 않는다 —
 * Supabase 쪽 CAPTCHA 를 켜기 전에 이 코드를 먼저 배포해도 지금처럼 동작한다.
 * 스크립트·프레임 오리진은 next.config.js CSP(THIRD_PARTY.turnstile)와 묶여 있다.
 */

export const TURNSTILE_SCRIPT =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

export const turnstileSiteKey = () => process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || ''

interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string
      language: string
      size: 'flexible'
      callback(token: string): void
      'expired-callback'(): void
      'error-callback'(): void
    }
  ): string
  reset(widgetId: string): void
  remove(widgetId: string): void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let loading: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = TURNSTILE_SCRIPT
    script.async = true
    // 실패하면 다음 시도가 새로 받도록 대기 중인 약속과 스크립트 태그를 모두 지운다
    const fail = (message: string) => {
      loading = null
      script.remove()
      reject(new Error(message))
    }
    // 받은 뒤에도 약속을 비운다 — 다음 호출은 window.turnstile 을 직접 확인하고, 없어졌다면 새로 받는다
    script.onload = () => {
      if (!window.turnstile) return fail('turnstile missing')
      loading = null
      resolve(window.turnstile)
    }
    script.onerror = () => fail('turnstile load failed')
    document.head.appendChild(script)
  })
  return loading
}

/** load 가 이 시간 안에 오지 않으면(멈춘 리소스 등) 기다리지 않고 받기 시작한다 — 토큰 없이 인증이 막히지 않게 */
export const TURNSTILE_LOAD_WAIT_MS = 4000

/**
 * 페이지 로드가 끝나고 브라우저가 한가할 때 fn 을 부른다. 돌려준 함수로 취소한다.
 * Turnstile 스크립트(모바일에서 2MB 남짓)가 첫 화면 그리기와 다투지 않게 한다(2026-12-02 Lighthouse).
 */
function afterPageLoad(fn: () => void): () => void {
  let cancelled = false
  let started = false
  let idleHandle: number | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let fallback: ReturnType<typeof setTimeout> | null = null
  const run = () => {
    if (cancelled || started) return
    started = true
    window.removeEventListener('load', run)
    if (fallback !== null) clearTimeout(fallback)
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(() => !cancelled && fn(), { timeout: 2000 })
    } else {
      timer = setTimeout(() => !cancelled && fn(), 0)
    }
  }
  if (document.readyState === 'complete') run()
  else {
    window.addEventListener('load', run, { once: true })
    fallback = setTimeout(run, TURNSTILE_LOAD_WAIT_MS)
  }
  return () => {
    cancelled = true
    window.removeEventListener('load', run)
    if (fallback !== null) clearTimeout(fallback)
    if (idleHandle !== null && typeof window.cancelIdleCallback === 'function')
      window.cancelIdleCallback(idleHandle)
    if (timer !== null) clearTimeout(timer)
  }
}

/** Turnstile 은 중국어 번체를 zh-tw 로 받는다 — 이 사이트의 zh 는 번체다 */
const WIDGET_LANGUAGE: Record<string, string> = { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-tw' }

export interface TurnstileHandle {
  /** 토큰은 한 번만 쓸 수 있다. Auth 요청을 보낸 뒤에는 새 토큰을 받도록 되돌린다 */
  reset(): void
}

/** 스크립트를 못 받았을 때의 안내 — 화면 언어로 번역해 넘긴다 */
export interface TurnstileCopy {
  loadFailed: string
  retry: string
}

interface TurnstileProps {
  siteKey: string
  language: string
  copy: TurnstileCopy
  onToken(token: string | null): void
}

export const Turnstile = forwardRef<TurnstileHandle, TurnstileProps>(function Turnstile(
  { siteKey, language, copy, onToken },
  ref
) {
  const container = useRef<HTMLDivElement>(null)
  // 스크립트 요청이 잠깐 실패하면 토큰 없이 모든 요청이 막힌다 — 알리고 다시 불러오게 한다
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const widgetId = useRef<string | null>(null)
  const tokenHandler = useRef(onToken)
  tokenHandler.current = onToken

  useImperativeHandle(ref, () => ({
    reset() {
      tokenHandler.current(null)
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current)
    },
  }))

  useEffect(() => {
    let active = true
    const cancel = afterPageLoad(() =>
      loadTurnstile()
        .then(api => {
          if (!active || !container.current) return
          widgetId.current = api.render(container.current, {
            sitekey: siteKey,
            language: WIDGET_LANGUAGE[language] ?? 'auto',
            size: 'flexible',
            callback: token => tokenHandler.current(token),
            'expired-callback': () => tokenHandler.current(null),
            'error-callback': () => tokenHandler.current(null),
          })
        })
        .catch(() => {
          tokenHandler.current(null)
          if (active) setLoadFailed(true)
        })
    )
    return () => {
      active = false
      cancel()
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current)
      widgetId.current = null
      // 지운 위젯의 토큰은 새 위젯의 확인과 맞지 않는다 — 함께 버린다
      tokenHandler.current(null)
    }
  }, [siteKey, language, attempt])

  return (
    <div data-testid='turnstile'>
      <div ref={container} className='min-h-[65px]' />
      {loadFailed && (
        <p role='alert' className='text-destructive'>
          {copy.loadFailed}{' '}
          <button
            type='button'
            className='underline underline-offset-4'
            onClick={() => {
              setLoadFailed(false)
              setAttempt(value => value + 1)
            }}
          >
            {copy.retry}
          </button>
        </p>
      )}
    </div>
  )
})

export interface AuthCaptcha {
  /** 사이트 키가 있고 이 화면이 CAPTCHA 를 요구할 때만 true */
  enabled: boolean
  /** 켜져 있는데 아직 토큰이 없다 — 요청을 보내지 않는다 */
  missing: boolean
  /** Supabase Auth 요청 options 에 펼쳐 넣는다. 꺼져 있으면 빈 객체 */
  options: { captchaToken?: string }
  reset(): void
  widget: ReactNode
}

/** 가입·로그인·비밀번호 찾기·재발송 화면의 Turnstile 상태. 비밀번호 바꾸기(reset)는 쓰지 않는다 */
export function useAuthCaptcha(
  active: boolean,
  language: string,
  copy: TurnstileCopy
): AuthCaptcha {
  const siteKey = turnstileSiteKey()
  const enabled = active && !!siteKey
  const [token, setToken] = useState<string | null>(null)
  const handle = useRef<TurnstileHandle>(null)
  return {
    enabled,
    missing: enabled && !token,
    options: enabled && token ? { captchaToken: token } : {},
    reset() {
      if (enabled) handle.current?.reset()
    },
    widget: enabled ? (
      <Turnstile
        ref={handle}
        siteKey={siteKey}
        language={language}
        copy={copy}
        onToken={setToken}
      />
    ) : null,
  }
}
