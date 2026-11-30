import Script from 'next/script'
import { MetaPixelPageViews } from './meta-pixel-page-views'

/**
 * 방문 분석(Google Analytics 4)과 광고 측정(Meta 픽셀) 태그.
 *
 * ID 는 Vercel 환경 변수로 넣는다 — 없으면 태그를 싣지 않는다(로컬·Preview 는 기본으로 꺼진다).
 * ID 는 인라인 스크립트에 그대로 들어가므로 형식이 맞을 때만 쓴다(잘못된 값이 스크립트가 되지 않게).
 * 스크립트·전송 오리진은 next.config.js CSP(THIRD_PARTY.googleAnalytics·metaPixel)와 묶여 있고,
 * 수집 사실은 개인정보처리방침 제13조(행태정보)에 공개한다 — 태그를 더하면 셋을 함께 고친다.
 */

export const GA_SCRIPT_ORIGIN = 'https://www.googletagmanager.com'
export const META_PIXEL_SCRIPT = 'https://connect.facebook.net/en_US/fbevents.js'

const GA_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/
const META_PIXEL_ID_PATTERN = /^\d{5,20}$/

export interface AnalyticsIds {
  gaId: string | null
  metaPixelId: string | null
}

/** 환경 변수에서 형식이 맞는 ID 만 고른다 */
export function analyticsIds(env: Record<string, string | undefined>): AnalyticsIds {
  const ga = env.NEXT_PUBLIC_GA_ID?.trim() ?? ''
  const pixel = env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? ''
  return {
    gaId: GA_ID_PATTERN.test(ga) ? ga : null,
    metaPixelId: META_PIXEL_ID_PATTERN.test(pixel) ? pixel : null,
  }
}

export function gaInitScript(gaId: string): string {
  return [
    'window.dataLayer = window.dataLayer || [];',
    'function gtag(){dataLayer.push(arguments);}',
    "gtag('js', new Date());",
    `gtag('config', '${gaId}');`,
  ].join('\n')
}

// Meta 가 안내하는 기본 코드에서 noscript 이미지만 뺐다(이 사이트는 JS 없이 거의 쓸 수 없다)
export function metaPixelInitScript(pixelId: string): string {
  return [
    '!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?',
    'n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;',
    "n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;",
    't.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}',
    `(window, document,'script','${META_PIXEL_SCRIPT}');`,
    // 주소 바뀜(pushState) 자동 집계를 끈다 — 이동마다의 PageView 는 MetaPixelPageViews 가 한 번씩 보낸다
    'fbq.disablePushState = true;',
    `fbq('init', '${pixelId}');`,
    "fbq('track', 'PageView');",
  ].join('\n')
}

// NEXT_PUBLIC_ 값은 빌드 때 글자 그대로 바뀌므로 process.env.이름 형태로 적는다
const BUILD_ENV = {
  NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID,
  NEXT_PUBLIC_META_PIXEL_ID: process.env.NEXT_PUBLIC_META_PIXEL_ID,
}

export function AnalyticsTags({ env = BUILD_ENV }: { env?: Record<string, string | undefined> }) {
  const { gaId, metaPixelId } = analyticsIds(env)
  return (
    <>
      {gaId && (
        <>
          <Script
            id='ga-loader'
            src={`${GA_SCRIPT_ORIGIN}/gtag/js?id=${gaId}`}
            strategy='afterInteractive'
          />
          <Script id='ga-init' strategy='afterInteractive'>
            {gaInitScript(gaId)}
          </Script>
        </>
      )}
      {metaPixelId && (
        <>
          <Script id='meta-pixel' strategy='afterInteractive'>
            {metaPixelInitScript(metaPixelId)}
          </Script>
          <MetaPixelPageViews />
        </>
      )}
    </>
  )
}
