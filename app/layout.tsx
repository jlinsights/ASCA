import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
// 한글 Noto Sans·Serif KR 은 글자 범위별 조각으로 싣는다 — 쓰인 글자가 든 조각만 받는다
import './fonts/korean-slices.css'
import { ClientProviders } from '@/components/client-providers'

// UI 본문 - Pretendard (한글+라틴). next/font 에 없어 공식 dynamic-subset CDN 으로 싣는다.
// 버전을 고정해야 CSP(next.config.js THIRD_PARTY.pretendard)와 캐시가 어긋나지 않는다.
const PRETENDARD_CSS =
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css'

// 영문 디스플레이 - Playfair Display (ASCA Ink System, DESIGN.md §3)
// Variable woff2, Latin subset — public/fonts/playfair-display/ (OFL)
const playfair = localFont({
  src: [
    {
      path: '../public/fonts/playfair-display/PlayfairDisplay-Latin-Variable.woff2',
      weight: '400 700',
      style: 'normal',
    },
    {
      path: '../public/fonts/playfair-display/PlayfairDisplay-Latin-Italic-Variable.woff2',
      weight: '400 700',
      style: 'italic',
    },
  ],
  display: 'swap',
  variable: '--font-display',
})

// 번체 한자 - Noto Serif TC (협회명·슬로건 등 [lang=zh-Hant] / .cjk-tc-strict 전용, BRAND.md §3)
// unicode-range 조각이라 실제로 쓰인 글자만 받는다. CSS 변수는 globals.css :root 에서 정의한다.
const NOTO_SERIF_TC_CSS =
  'https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600;700&display=swap'

// 한국어 산세리프 폴백 - Noto Sans KR (Pretendard 가 못 실렸을 때만 쓰인다)
// woff2 로컬 파일 — public/fonts/noto-sans-kr/ (OFL)
// 라틴 조각은 globals.css, 한글 조각은 app/fonts/korean-slices.css 의 @font-face 다. CSS 변수는 :root 에서 잡는다.
// (next/font/local 은 같은 weight 에 unicode-range 분리를 지원하지 않아 수동 선언)

// 한국어 세리프 - Noto Serif KR (서예 작품 제목용)
// woff2 로컬 파일 — public/fonts/noto-serif-kr/ (OFL)
// Noto Sans KR 과 같은 이유로 globals.css @font-face + :root 변수 선언

import { headers } from 'next/headers'
import { constructMetadata } from '@/lib/seo'
import { HTML_LANG, languageFromHeader, LOCALE_HEADER } from '@/lib/i18n/locale-routing'
import { loadLocale } from '@/lib/i18n/locales'
import { JsonLd } from '@/components/json-ld'
import { KakaoScript } from '@/components/seo/kakao-script'
import { Header } from '@/components/header/header'
import { SkipLink } from '@/components/layout/skip-link'
import { SiteWidgets } from '@/components/third-party/site-widgets'
import { AnalyticsTags } from '@/components/third-party/analytics-tags'

// root layout은 정적 콘텐츠 이모저모를 렌더링하므로 force-dynamic 불필요

// google-adsense-account 는 Google 이 <head> 에서만 읽는다 — metadata.other 로 <head> 에 넣는다.
const ADSENSE_ACCOUNT = 'ca-pub-3536211002609340'

// Google Search Console·네이버 서치어드바이저 소유 확인(HTML 태그 방식) 코드. Vercel 환경 변수에 넣고
// 다시 배포하면 <head> 에 붙는다. 값이 없으면 태그를 달지 않는다
const GOOGLE_SITE_VERIFICATION = process.env.GOOGLE_SITE_VERIFICATION
const NAVER_SITE_VERIFICATION = process.env.NAVER_SITE_VERIFICATION

export const metadata: Metadata = {
  ...constructMetadata(),
  ...(GOOGLE_SITE_VERIFICATION ? { verification: { google: GOOGLE_SITE_VERIFICATION } } : {}),
  other: {
    'google-adsense-account': ADSENSE_ACCOUNT,
    ...(NAVER_SITE_VERIFICATION ? { 'naver-site-verification': NAVER_SITE_VERIFICATION } : {}),
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // 언어는 proxy 가 주소(/en·/ja·/zh)를 보고 단 요청 헤더로 받는다(lib/i18n/locale-routing.ts).
  // 헤더를 읽으므로 모든 페이지가 요청 시점 렌더다 — 2026-11-09 기준 이미 전부 그랬다
  const language = languageFromHeader((await headers()).get(LOCALE_HEADER))
  // 한국어 표는 번들에 있다. 다른 언어는 서버에서 표를 읽어 넘겨 첫 HTML 부터 그 언어로 그린다
  const localeTable = language === 'ko' ? undefined : await loadLocale(language)
  return (
    <html lang={HTML_LANG[language]} suppressHydrationWarning>
      <head>
        <link rel='preconnect' href='https://cdn.jsdelivr.net' crossOrigin='anonymous' />
        <link rel='stylesheet' href={PRETENDARD_CSS} crossOrigin='anonymous' />
        <link rel='preconnect' href='https://fonts.gstatic.com' crossOrigin='anonymous' />
        <link rel='stylesheet' href={NOTO_SERIF_TC_CSS} />
        <KakaoScript />
        {/* Global JSON-LD for AEO */}
        <JsonLd />
      </head>
      <body
        className={`${playfair.variable} font-sans bg-background transition-colors duration-300`}
        suppressHydrationWarning={true}
      >
        <ClientProviders language={language} localeTable={localeTable}>
          <SkipLink />
          <div className='min-h-screen flex flex-col relative'>
            <Header transparentOnTop={true} />

            <main id='main-content' className='flex-1 relative z-10 scroll-mt-20'>
              {children}
            </main>
          </div>
          {/* 언어 컨텍스트가 필요하다(카카오톡 버튼의 접근 이름) — ClientProviders 안에 둔다 */}
          <SiteWidgets />
        </ClientProviders>
        {/* GA4·Meta 픽셀 — 환경 변수에 ID 가 있을 때만 싣는다 */}
        <AnalyticsTags />
      </body>
    </html>
  )
}
