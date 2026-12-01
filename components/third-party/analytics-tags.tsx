import { AnalyticsClient } from './analytics-client'

/**
 * 방문 분석(Google Analytics 4)과 광고 측정(Meta 픽셀) 태그.
 *
 * ID 는 Vercel 환경 변수로 넣는다 — 없으면 아무것도 싣지 않는다(로컬·Preview 는 기본으로 꺼진다).
 * ID 는 스크립트 주소·명령에 들어가므로 형식이 맞을 때만 쓴다.
 * 스크립트·전송 오리진은 next.config.js CSP(THIRD_PARTY.googleAnalytics·metaPixel)와 묶여 있고,
 * 수집 사실과 거부 방법은 개인정보처리방침 제13조에 공개한다 — 태그를 더하면 셋을 함께 고친다.
 */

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

// NEXT_PUBLIC_ 값은 빌드 때 글자 그대로 바뀌므로 process.env.이름 형태로 적는다
const BUILD_ENV = {
  NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID,
  NEXT_PUBLIC_META_PIXEL_ID: process.env.NEXT_PUBLIC_META_PIXEL_ID,
}

export function AnalyticsTags({ env = BUILD_ENV }: { env?: Record<string, string | undefined> }) {
  const { gaId, metaPixelId } = analyticsIds(env)
  if (!gaId && !metaPixelId) return null
  return <AnalyticsClient gaId={gaId} metaPixelId={metaPixelId} />
}
