'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

/**
 * GA4·Meta 픽셀을 브라우저에서 시작한다. 서버의 AnalyticsTags 가 형식을 확인한 ID 만 넘긴다.
 *
 * - 수집 거부: 이 브라우저에 거부가 저장돼 있거나(개인정보처리방침의 거부 버튼) 브라우저가 Global Privacy
 *   Control 을 보내면 두 도구를 아예 불러오지 않는다. 쿠키 차단만으로는 픽셀 전송이 멈추지 않아서다.
 * - 픽셀 대기열(fbq)은 첫 효과에서 바로 만든다 — 스크립트가 받아지기 전에 페이지를 옮겨도 PageView 가
 *   대기열에 쌓였다가 보내진다. 링크 이동은 루트 레이아웃을 다시 그리지 않으므로 이동마다 직접 보낸다.
 *   픽셀의 자동 집계(pushState)는 꺼서 같은 이동이 두 번 세지지 않게 한다.
 * - GA4 는 기본 설정(향상된 측정)이 주소 변경을 페이지뷰로 센다.
 */

export const GA_SCRIPT_ORIGIN = 'https://www.googletagmanager.com'
export const META_PIXEL_SCRIPT = 'https://connect.facebook.net/en_US/fbevents.js'
export const ANALYTICS_OPT_OUT_KEY = 'asca-analytics-optout'

type QueueFn = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void
  queue: unknown[]
  push: unknown
  loaded: boolean
  version: string
  disablePushState?: boolean
}

declare global {
  interface Window {
    fbq?: QueueFn
    _fbq?: QueueFn
  }
  interface Navigator {
    globalPrivacyControl?: boolean
  }
}

export function analyticsOptedOut(): boolean {
  try {
    if (window.localStorage.getItem(ANALYTICS_OPT_OUT_KEY) === '1') return true
  } catch {
    // 저장소를 쓸 수 없는 브라우저 — 아래 GPC 만 본다
  }
  return navigator.globalPrivacyControl === true
}

function loadScript(src: string) {
  const script = document.createElement('script')
  script.src = src
  script.async = true
  document.head.appendChild(script)
}

function startGa(gaId: string) {
  window.dataLayer = window.dataLayer || []
  // gtag.js 는 arguments 객체 그대로를 읽는다 — 배열로 바꾸면 명령이 무시된다
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', gaId)
  loadScript(`${GA_SCRIPT_ORIGIN}/gtag/js?id=${gaId}`)
}

function startMetaPixel(pixelId: string) {
  if (!window.fbq) {
    // Meta 기본 코드의 대기열과 같은 모양 — fbevents.js 가 받아지면 쌓인 명령을 처리한다
    const fbq = function () {
      // eslint-disable-next-line prefer-rest-params
      const args = arguments
      if (fbq.callMethod) fbq.callMethod.apply(fbq, args as unknown as unknown[])
      else fbq.queue.push(args)
    } as unknown as QueueFn
    fbq.push = fbq
    fbq.loaded = true
    fbq.version = '2.0'
    fbq.queue = []
    window.fbq = fbq
    window._fbq = window._fbq || fbq
    loadScript(META_PIXEL_SCRIPT)
  }
  window.fbq.disablePushState = true
  window.fbq('init', pixelId)
  window.fbq('track', 'PageView')
}

export function AnalyticsClient({
  gaId,
  metaPixelId,
}: {
  gaId: string | null
  metaPixelId: string | null
}) {
  const pathname = usePathname()
  // null: 아직 시작 전 / false: 거부돼 아무것도 싣지 않음 / true: 픽셀을 시작함
  const pixelStarted = useRef<boolean | null>(null)

  useEffect(() => {
    if (pixelStarted.current === null) {
      if (analyticsOptedOut()) {
        pixelStarted.current = false
        return
      }
      if (gaId) startGa(gaId)
      if (metaPixelId) startMetaPixel(metaPixelId)
      pixelStarted.current = Boolean(metaPixelId)
      return
    }
    if (pixelStarted.current && !analyticsOptedOut()) window.fbq?.('track', 'PageView')
  }, [pathname, gaId, metaPixelId])

  // 다른 탭에서 거부하면 이미 열린 이 탭도 멈춘다 — 픽셀 이동 집계를 끊고 GA 전송을 끈다(ga-disable-ID)
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== ANALYTICS_OPT_OUT_KEY || !analyticsOptedOut()) return
      pixelStarted.current = false
      // 스크립트가 아직 안 받아졌으면 대기열의 init·PageView 가 나중에 나간다 — 비우고, 받아진 뒤라면
      // consent revoke 로 이후 전송을 막는다(Meta 픽셀 동의 API)
      if (window.fbq) {
        window.fbq.queue.length = 0
        window.fbq('consent', 'revoke')
      }
      if (gaId) (window as unknown as Record<string, boolean>)[`ga-disable-${gaId}`] = true
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [gaId])

  return null
}
