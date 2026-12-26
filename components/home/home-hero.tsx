'use client'

import { preload } from 'react-dom'
import { useLanguage } from '@/contexts/language-context'
import type { ContestPhase } from '@/app/contests/_components/contest-23-data'
import { HomeNextContest } from './home-next-contest'

// 첫 화면은 작품 한 점과 협회명만 둔다(2026-12-26). 버튼·카드·수치는 아래 섹션으로 내렸다.
// 작품은 획이 잘리지 않게 통째로(contain) 보인다. 배경색은 스캔 종이색과 같아 경계가 보이지 않는다.
// 가로 화면은 「法古創新」, 세로 화면은 「无碍」 — 화면 비율에 맞는 한 점만 내려받는다.
const PORTRAIT = '(max-aspect-ratio: 1/1)'
const LANDSCAPE = `not all and ${PORTRAIT}`

const WORKS = {
  landscape: {
    file: 'beopgo-changsin',
    widths: [1440, 2400],
    width: 2400,
    height: 978,
    sizes: '100vw',
  },
  portrait: { file: 'muae', widths: [720, 1080], width: 1080, height: 2336, sizes: '60vw' },
} as const

const srcSet = (work: (typeof WORKS)[keyof typeof WORKS], type: 'avif' | 'webp') =>
  work.widths.map(w => `/images/home/${work.file}-${w}.${type} ${w}w`).join(', ')

/**
 * 가장 큰 그림이라 글꼴·스크립트보다 뒤에 받으면 느린 휴대전화에서 늦게 뜬다 — 문서 머리에서 먼저 알린다.
 * 방향 조건이 서로 배타라 한 점만 받는다. href 없는 <link> 는 React 가 머리로 올리지 않아 함수로 부른다.
 */
function preloadWork(work: (typeof WORKS)[keyof typeof WORKS], media: string) {
  preload(`/images/home/${work.file}-${work.widths[0]}.avif`, {
    as: 'image',
    type: 'image/avif',
    media,
    imageSrcSet: srcSet(work, 'avif'),
    imageSizes: work.sizes,
    fetchPriority: 'high',
  })
}

interface HomeHeroProps {
  /** 진행 중인 제23회의 단계 — 서버가 정해 넘기고, 브라우저가 열릴 때 지금 시각으로 다시 본다 */
  contestPhase: ContestPhase
}

export function HomeHero({ contestPhase }: HomeHeroProps) {
  const { t, language } = useLanguage()
  const { landscape, portrait } = WORKS
  preloadWork(portrait, PORTRAIT)
  preloadWork(landscape, LANDSCAPE)

  return (
    <section className='asca-hero' aria-labelledby='asca-hero-title'>
      <picture className='asca-hero__art'>
        <source
          media={PORTRAIT}
          type='image/avif'
          srcSet={srcSet(portrait, 'avif')}
          sizes={portrait.sizes}
          width={portrait.width}
          height={portrait.height}
        />
        <source
          media={PORTRAIT}
          srcSet={srcSet(portrait, 'webp')}
          sizes={portrait.sizes}
          width={portrait.width}
          height={portrait.height}
        />
        <source type='image/avif' srcSet={srcSet(landscape, 'avif')} sizes={landscape.sizes} />
        {/* eslint-disable-next-line @next/next/no-img-element -- art direction: one file per orientation */}
        <img
          src={`/images/home/${landscape.file}-1440.webp`}
          srcSet={srcSet(landscape, 'webp')}
          sizes={landscape.sizes}
          width={landscape.width}
          height={landscape.height}
          alt={t('homeHeroArtAlt')}
          fetchPriority='high'
          decoding='async'
        />
      </picture>
      <div className='asca-hero__foot'>
        <div>
          {language !== 'en' && <p className='asca-hero__prefix'>{t('homeHeroPrefix')}</p>}
          <h1
            id='asca-hero-title'
            className={`asca-hero__title${language === 'en' ? ' asca-hero__title--latin' : ''}`}
          >
            {t('homeHeroTitle')}
          </h1>
          {/* 화면 언어와 다른 쪽 공식 명칭 — 영어 화면에는 한자, 나머지에는 영어 */}
          <p className='asca-hero__sub' lang={language === 'en' ? 'zh-Hant' : 'en'}>
            {t('homeHeroSub')}
          </p>
        </div>
        <div className='asca-hero__notes'>
          <HomeNextContest initialPhase={contestPhase} />
          <p className='asca-hero__credit' lang='zh-Hant'>
            <span className='asca-hero__credit-landscape'>惺谷 林炫圻 「法古創新」 2008</span>
            <span className='asca-hero__credit-portrait'>惺谷 林炫圻 「无碍」 2020</span>
          </p>
        </div>
      </div>
    </section>
  )
}
