import { Metadata } from 'next'
import { defaultSEO } from './seo-constants'
import { SOCIAL_LINKS } from './social-links'
import { HEADQUARTERS } from './content/contact-info'

interface SEOProps {
  title?: string
  description?: string
  image?: string
  url?: string
  type?: 'website' | 'article'
}

export { defaultSEO }

export function constructMetadata({
  title = defaultSEO.title,
  description = defaultSEO.description,
  image = defaultSEO.image,
  url,
  type = 'website',
}: SEOProps = {}): Metadata {
  // url 을 준 경우에만 canonical·og:url 을 단다. 루트 레이아웃이 기본값(홈 주소)을 달면 모든 하위 페이지가
  // 그것을 물려받아 "나는 홈의 사본"이라고 검색엔진에 알리게 된다(2026-10-24 수정).
  const fullTitle = title === defaultSEO.title ? title : `${title} | ASCA`

  return {
    title: fullTitle,
    description,
    openGraph: {
      title: fullTitle,
      description,
      ...(url ? { url } : {}),
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
      type,
      siteName: defaultSEO.siteName,
      locale: 'ko_KR',
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [image],
    },
    metadataBase: new URL(defaultSEO.url),
    ...(url ? { alternates: { canonical: url } } : {}),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '48x48' },
        { url: '/icon.svg', type: 'image/svg+xml' },
        { url: '/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      ],
      apple: { url: '/favicon/apple-touch-icon.png', sizes: '180x180' },
      other: [{ rel: 'mask-icon', url: '/favicon/safari-pinned-tab.svg', color: '#0b1733' }],
    },
    manifest: '/site.webmanifest',
  }
}

// JSON-LD Generators for AEO
export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: '동양서예협회',
    legalName: '사단법인 동양서예협회',
    // 영문 정식 명칭은 The Asian Society of Calligraphic Arts (ASCA). 'oriental calligraphy' 는 협회명이 아니라 분야 설명으로만 쓴다
    alternateName: [
      'ASCA',
      'The Asian Society of Calligraphic Arts',
      'The Asian Society of Calligraphic Arts (ASCA)',
      '東洋書藝協會',
    ],
    description:
      "The Asian Society of Calligraphic Arts (ASCA) is Korea's society for oriental calligraphy, holding the Korea Oriental Calligraphy Exhibition.",
    knowsAbout: [
      'Oriental calligraphy',
      'East Asian calligraphy',
      'Korean calligraphy (Seoye)',
      '서예',
    ],
    url: defaultSEO.url,
    logo: encodeURI(`${defaultSEO.url}/logo/Logo & Tagline_black BG.png`).replace('&', '%26'),
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+82-502-5550-8700',
      contactType: 'customer service',
      areaServed: 'KR',
      availableLanguage: 'Korean',
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: HEADQUARTERS.street,
      addressLocality: HEADQUARTERS.locality,
      addressRegion: HEADQUARTERS.region,
      postalCode: HEADQUARTERS.postalCode,
      addressCountry: 'KR',
    },
    sameAs: SOCIAL_LINKS.map(link => link.href),
  }
}

export function generateWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: defaultSEO.siteName,
    alternateName: ['ASCA', 'The Asian Society of Calligraphic Arts'],
    url: defaultSEO.url,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${defaultSEO.url}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}
